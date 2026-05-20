import { useState, useEffect, useCallback, useRef } from 'react';
import { InterviewStep, KanbanState } from '../types/kanban';
import { getInterviewFlow, getCandidatesByPosition, updateCandidateStage } from '../services/positionService';

export interface UsePositionBoardResult {
  positionName: string;
  steps: InterviewStep[];
  kanbanState: KanbanState;
  loading: boolean;
  error: string | null;
  moveCandidate: (
    candidateId: number,
    applicationId: number,
    fromStepName: string,
    toStepName: string
  ) => Promise<void>;
}

export function usePositionBoard(positionId: number): UsePositionBoardResult {
  const [positionName, setPositionName] = useState('');
  const [steps, setSteps] = useState<InterviewStep[]>([]);
  const [kanbanState, setKanbanState] = useState<KanbanState>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const errorTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sets an error message that auto-clears after 5 s; cleans up any pending timer
  const setErrorWithAutoClear = useCallback((message: string | null) => {
    if (errorTimerRef.current) {
      clearTimeout(errorTimerRef.current);
      errorTimerRef.current = null;
    }
    setError(message);
    if (message !== null) {
      errorTimerRef.current = setTimeout(() => setError(null), 5000);
    }
  }, []);

  // Clear the timer when the hook unmounts
  useEffect(() => {
    return () => {
      if (errorTimerRef.current) clearTimeout(errorTimerRef.current);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        setLoading(true);
        setError(null);

        const [flowResponse, candidates] = await Promise.all([
          getInterviewFlow(positionId),
          getCandidatesByPosition(positionId),
        ]);

        if (cancelled) return;

        const { positionName: name, interviewFlow } = flowResponse.interviewFlow;
        const sortedSteps = [...interviewFlow.interviewSteps].sort(
          (a, b) => a.orderIndex - b.orderIndex
        );

        // Build kanban state: group candidates by their current step name
        const initialState: KanbanState = {};
        for (const step of sortedSteps) {
          initialState[step.name] = [];
        }
        for (const candidate of candidates) {
          if (initialState[candidate.currentInterviewStep] !== undefined) {
            initialState[candidate.currentInterviewStep].push(candidate);
          }
        }

        setPositionName(name);
        setSteps(sortedSteps);
        setKanbanState(initialState);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Error loading position data');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [positionId]);

  const moveCandidate = useCallback(
    async (
      candidateId: number,
      applicationId: number,
      fromStepName: string,
      toStepName: string
    ) => {
      if (fromStepName === toStepName) return;

      const toStep = steps.find((s) => s.name === toStepName);
      if (!toStep) return;

      // Optimistic update: move card immediately in local state
      setKanbanState((prev) => {
        const movedCandidate = prev[fromStepName]?.find((c) => c.id === candidateId);
        if (!movedCandidate) return prev;
        const updated = { ...movedCandidate, currentInterviewStep: toStepName };
        return {
          ...prev,
          [fromStepName]: prev[fromStepName].filter((c) => c.id !== candidateId),
          [toStepName]: [...(prev[toStepName] ?? []), updated],
        };
      });

      try {
        await updateCandidateStage(candidateId, applicationId, toStep.id);
      } catch (err) {
        // Revert on API failure
        setKanbanState((prev) => {
          const candidate = prev[toStepName]?.find((c) => c.id === candidateId);
          if (!candidate) return prev;
          const reverted = { ...candidate, currentInterviewStep: fromStepName };
          return {
            ...prev,
            [toStepName]: prev[toStepName].filter((c) => c.id !== candidateId),
            [fromStepName]: [...(prev[fromStepName] ?? []), reverted],
          };
        });
        setErrorWithAutoClear(err instanceof Error ? err.message : 'Failed to update candidate stage');
      }
    },
    [steps, setErrorWithAutoClear]
  );

  return { positionName, steps, kanbanState, loading, error, moveCandidate };
}

import { InterviewFlowResponse, CandidateApplication } from '../types/kanban';

const BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3010';

export async function getInterviewFlow(positionId: number): Promise<InterviewFlowResponse> {
  const response = await fetch(`${BASE_URL}/position/${positionId}/interviewflow`);
  if (!response.ok) {
    throw new Error(`Failed to fetch interview flow: ${response.statusText}`);
  }
  return response.json();
}

export async function getCandidatesByPosition(positionId: number): Promise<CandidateApplication[]> {
  const response = await fetch(`${BASE_URL}/position/${positionId}/candidates`);
  if (!response.ok) {
    throw new Error(`Failed to fetch candidates: ${response.statusText}`);
  }
  return response.json();
}

export async function updateCandidateStage(
  candidateId: number,
  applicationId: number,
  interviewStepId: number
): Promise<void> {
  const response = await fetch(`${BASE_URL}/candidates/${candidateId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      applicationId: String(applicationId),
      currentInterviewStep: String(interviewStepId),
    }),
  });
  if (!response.ok) {
    throw new Error(`Failed to update candidate stage: ${response.statusText}`);
  }
}

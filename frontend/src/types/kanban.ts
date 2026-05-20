export interface InterviewStep {
  id: number;
  interviewFlowId: number;
  interviewTypeId: number;
  name: string;
  orderIndex: number;
}

export interface CandidateApplication {
  id: number;            // candidate.id → :id param in PUT /candidates/:id
  applicationId: number; // → body.applicationId
  fullName: string;
  currentInterviewStep: string; // step name (not ID) as returned by the API
  averageScore: number;
}

export interface InterviewFlowResponse {
  interviewFlow: {
    positionName: string;
    interviewFlow: {
      id: number;
      description: string;
      interviewSteps: InterviewStep[];
    };
  };
}

// Kanban board state: candidates grouped by step name
export type KanbanState = Record<string, CandidateApplication[]>;

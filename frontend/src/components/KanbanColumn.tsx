import React from 'react';
import { Droppable } from '@hello-pangea/dnd';
import { CandidateApplication, InterviewStep } from '../types/kanban';
import CandidateCard from './CandidateCard';

interface Props {
  step: InterviewStep;
  candidates: CandidateApplication[];
}

const KanbanColumn: React.FC<Props> = ({ step, candidates }) => {
  return (
    <div className="kanban-column" data-testid={`column-${step.name}`}>
      <div
        className="rounded-3"
        style={{ backgroundColor: '#e9ecef', minHeight: '200px' }}
      >
        {/* Column header */}
        <div className="d-flex justify-content-between align-items-center px-3 pt-3 pb-2">
          <span
            className="fw-semibold text-secondary"
            style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}
          >
            {step.name}
          </span>
          <span className="badge rounded-pill bg-secondary" style={{ fontSize: '0.75rem' }}>
            {candidates.length}
          </span>
        </div>

        {/* Droppable cards area */}
        <Droppable droppableId={step.name}>
          {(provided, snapshot) => (
            <div
              ref={provided.innerRef}
              {...provided.droppableProps}
              className="px-2 pb-2"
              style={{
                minHeight: '100px',
                backgroundColor: snapshot.isDraggingOver ? '#dee2e6' : 'transparent',
                borderRadius: '0 0 0.375rem 0.375rem',
                transition: 'background-color 0.15s ease',
              }}
            >
              {candidates.map((candidate, index) => (
                <CandidateCard
                  key={candidate.applicationId}
                  candidate={candidate}
                  index={index}
                />
              ))}
              {provided.placeholder}
              {candidates.length === 0 && !snapshot.isDraggingOver && (
                <div className="text-center text-muted py-4" style={{ fontSize: '0.82rem' }}>
                  Sin candidatos
                </div>
              )}
            </div>
          )}
        </Droppable>
      </div>
    </div>
  );
};

export default KanbanColumn;

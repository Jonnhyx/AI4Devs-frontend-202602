import React from 'react';
import { Card } from 'react-bootstrap';
import { StarFill } from 'react-bootstrap-icons';
import { Draggable } from '@hello-pangea/dnd';
import { CandidateApplication } from '../types/kanban';

interface Props {
  candidate: CandidateApplication;
  index: number;
}

const CandidateCard: React.FC<Props> = ({ candidate, index }) => {
  const score = candidate.averageScore;
  const scoreDisplay = score > 0 ? score.toFixed(1) : '–';

  return (
    <Draggable draggableId={String(candidate.applicationId)} index={index}>
      {(provided, snapshot) => (
        <Card
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          data-testid={`candidate-card-${candidate.applicationId}`}
          className="mb-2 shadow-sm border-0"
          style={{
            ...provided.draggableProps.style,
            opacity: snapshot.isDragging ? 0.85 : 1,
            cursor: snapshot.isDragging ? 'grabbing' : 'grab',
          }}
        >
          <Card.Body className="p-3">
            <p className="mb-1 fw-semibold text-dark" style={{ fontSize: '0.9rem' }}>
              {candidate.fullName}
            </p>
            <div className="d-flex align-items-center gap-1 text-warning" style={{ fontSize: '0.8rem' }}>
              <StarFill size={12} />
              <span className="text-muted">{scoreDisplay}</span>
            </div>
          </Card.Body>
        </Card>
      )}
    </Draggable>
  );
};

export default CandidateCard;

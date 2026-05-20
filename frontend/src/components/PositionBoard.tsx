import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Container, Spinner, Alert } from 'react-bootstrap';
import { ArrowLeft } from 'react-bootstrap-icons';
import { DragDropContext, DropResult } from '@hello-pangea/dnd';
import { usePositionBoard } from '../hooks/usePositionBoard';
import KanbanColumn from './KanbanColumn';
import './PositionBoard.css';

const PositionBoard: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const positionId = parseInt(id ?? '0', 10);

  const { positionName, steps, kanbanState, loading, error, moveCandidate } = usePositionBoard(positionId);

  const handleDragEnd = (result: DropResult) => {
    const { source, destination, draggableId } = result;
    // Dropped outside a droppable or released in the same column
    if (!destination || source.droppableId === destination.droppableId) return;

    const fromStepName = source.droppableId;
    const toStepName = destination.droppableId;
    const appId = parseInt(draggableId, 10);
    const candidate = kanbanState[fromStepName]?.find((c) => c.applicationId === appId);
    if (!candidate) return;

    moveCandidate(candidate.id, candidate.applicationId, fromStepName, toStepName);
  };

  if (loading) {
    return (
      <div
        className="d-flex justify-content-center align-items-center"
        style={{ minHeight: '60vh' }}
      >
        <Spinner animation="border" role="status">
          <span className="visually-hidden">Cargando...</span>
        </Spinner>
      </div>
    );
  }

  if (error) {
    return (
      <Container className="mt-4">
        <Alert variant="danger">{error}</Alert>
      </Container>
    );
  }

  return (
    <div className="d-flex flex-column" style={{ minHeight: '100vh', backgroundColor: '#f0f2f5' }}>
      {/* Header */}
      <div className="bg-white border-bottom px-4 py-3 d-flex align-items-center gap-3">
        <button
          data-testid="back-button"
          className="btn btn-link p-0 text-dark text-decoration-none"
          onClick={() => navigate('/positions')}
          aria-label="Volver al listado de posiciones"
        >
          <ArrowLeft size={22} />
        </button>
        <h5 data-testid="board-title" className="mb-0 fw-semibold">{positionName}</h5>
      </div>

      {/* Board */}
      <DragDropContext onDragEnd={handleDragEnd}>
        <div className="p-4 flex-grow-1">
          <div className="kanban-board">
            {steps.map((step) => (
              <KanbanColumn
                key={step.id}
                step={step}
                candidates={kanbanState[step.name] ?? []}
              />
            ))}
          </div>
        </div>
      </DragDropContext>
    </div>
  );
};

export default PositionBoard;

import "../styles/load-error.css";

interface LoadErrorProps {
  message: string;
  onRetry(): void;
}

export function LoadError({ message, onRetry }: LoadErrorProps) {
  return (
    <div className="load-error" role="alert">
      <p>{message}</p>
      <button type="button" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}

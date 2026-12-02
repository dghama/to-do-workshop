type TaskFieldErrorProps = {
  id: string;
  message: string | undefined;
};

export function TaskFieldError({ id, message }: TaskFieldErrorProps) {
  return message ? (
    <p className="field-error" id={id} role="alert">
      {message}
    </p>
  ) : null;
}

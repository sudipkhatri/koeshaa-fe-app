export function FormAlert({ message }: { message: string | undefined }) {
  if (!message) return null;
  return (
    <p role="alert" className="text-caption text-admin-danger">
      {message}
    </p>
  );
}

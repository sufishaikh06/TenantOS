// client/src/pages/food/ReadOnlyBanner.jsx
export default function ReadOnlyBanner({ role }) {
  return (
    <div
      role="status"
      className="rounded-md border border-[#9FC0E3] bg-[#D0E1F2] px-4 py-3 text-sm text-[#223A5E]"
    >
      <strong>Read-only access.</strong> You are signed in as a {role || 'viewer'}.
      You can view orders and metrics, but you cannot add items or change status.
    </div>
  );
}
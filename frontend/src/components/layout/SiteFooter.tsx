export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-line bg-surface print:hidden">
      <div className="mx-auto max-w-6xl px-4 py-8 text-base text-ink-soft sm:px-6">
        <p className="max-w-prose">
          NeuroLens is a student project for learning and demonstration. It is not a medical device
          and must not be used to diagnose anyone. For any health concern, see a doctor.
        </p>
      </div>
    </footer>
  );
}

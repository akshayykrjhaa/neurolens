import type { ReactNode } from "react";

const TONES = {
  caution: "border-caution bg-caution-wash text-caution",
  neutral: "border-teal bg-teal-wash text-teal-deep",
  danger: "border-danger bg-danger-wash text-danger",
} as const;

type NoticeProps = {
  tone: keyof typeof TONES;
  title: string;
  children?: ReactNode;
  role?: "alert" | "status";
};

export function Notice({ tone, title, children, role }: NoticeProps) {
  return (
    <div role={role} className={`border-l-4 px-4 py-3 ${TONES[tone]}`}>
      <p className="font-semibold">{title}</p>
      {children ? <div className="mt-1 text-ink">{children}</div> : null}
    </div>
  );
}

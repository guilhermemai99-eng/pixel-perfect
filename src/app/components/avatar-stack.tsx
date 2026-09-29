import { Avatar } from "@/app/components/avatar";
import { ProfileLink } from "@/app/components/profile-link";
import type { AvatarFace } from "@/lib/avatar";

const DEFAULT_VISIBLE = 3;

export function AvatarStack({
  faces,
  total,
  maxVisible = DEFAULT_VISIBLE,
  className,
}: {
  faces: AvatarFace[];
  /** Total going count for +N; defaults to faces.length */
  total?: number;
  maxVisible?: number;
  className?: string;
}) {
  if (faces.length === 0 && !total) return null;

  const visible = faces.slice(0, maxVisible);
  const going = typeof total === "number" ? total : faces.length;
  const overflow = Math.max(0, going - visible.length);

  return (
    <div
      className={["avatar-stack", className].filter(Boolean).join(" ")}
      aria-label={
        going === 1 ? "1 participant" : `${going} participants`
      }
    >
      {visible.map((face) => (
        <ProfileLink
          key={face.userId}
          handle={face.handle}
          className="avatar-stack-link"
        >
          <Avatar
            name={face.displayName}
            userId={face.userId}
            avatarPath={face.avatarPath}
            size="xs"
            className="avatar-stack-item"
            alt={face.displayName}
          />
        </ProfileLink>
      ))}
      {overflow > 0 ? (
        <span className="avatar-stack-more" aria-hidden>
          +{overflow}
        </span>
      ) : null}
    </div>
  );
}

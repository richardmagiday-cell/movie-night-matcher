import type { Member } from '../lib/types';

type Props = { members: Member[]; hostId: string; userId: string; progress?: Record<string, number>; total?: number };

export default function MemberList({ members, hostId, userId, progress, total }: Props) {
  return (
    <ul className="members">
      {members.map((m) => {
        const done = progress?.[m.id] ?? 0;
        return (
          <li key={m.id}>
            <span className="avatar" aria-hidden="true">{m.name.slice(0, 1).toUpperCase()}</span>
            <span className="member-name">
              {m.name}
              {m.id === userId && <span className="muted"> (you)</span>}
              {m.id === hostId && <span title="Host"> 👑</span>}
            </span>
            {progress && total ? (
              <span className="member-progress" aria-label={`${done} of ${total} swiped`}>
                <span style={{ width: `${(done / total) * 100}%` }} />
              </span>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

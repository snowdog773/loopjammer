import { ThreadItemProps } from "./ThreadItem";

export default function UserDetails({ thread }: ThreadItemProps) {
  return (
    <div className="w-24 flex flex-col items-center text-center">
      <img
        src={thread.user?.picture || "/default-avatar.png"}
        alt={thread.user?.userName || "User"}
        className="w-12 h-12 rounded-full object-cover mb-2"
      />
      <p className="text-sm font-medium">{thread.user?.userName}</p>
      <p className="text-xs text-gray-500">
        {new Date(parseInt(thread.createdAt)).toLocaleString("en-GB")}
      </p>
      {thread.user?.postCount && (
        <p className="text-xs text-gray-400">Posts: {thread.user.postCount}</p>
      )}
    </div>
  );
}

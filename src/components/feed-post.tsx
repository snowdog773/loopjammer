// components/Post.tsx
import { Card, CardContent } from "@/components/ui/card";
import { IconRobotFace } from "@tabler/icons-react";
interface User {
  userName?: string;
  picture?: string;
}

interface PostProps {
  content: string;
  date: string;
  user?: User;
}

export function FeedPost(props: PostProps) {
  const { content, date } = props;
  const userName = props.user?.userName || "Unknown User";
  const picture = props.user?.picture;
  return (
    <Card className="w-full max-w-2xl mx-auto mb-4 rounded-2xl shadow-md">
      <div className="flex">
        {/* Left User Section */}
        <div className="w-40 flex flex-col items-center space-y-3 border-r border-slate-200 p-4">
          {/* Avatar Placeholder */}
          <div className="w-16 h-16 rounded-full bg-slate-300 flex items-center justify-center text-slate-600 font-bold">
            {picture ? (
              <img src={picture} className="rounded-full" />
            ) : (
              <IconRobotFace />
            )}
          </div>

          {/* Username */}
          <p className="font-semibold text-slate-800">{userName}</p>

          {/* User Stats (placeholders for now) */}
          <div className="text-xs text-slate-500 text-center space-y-1">
            <p>Posts: 0</p>
            <p>Level: 1</p>
          </div>
        </div>

        {/* Main Content Section */}
        <CardContent className="flex-1 flex flex-col justify-between p-4">
          {/* Post Content */}
          <div className="mb-4">
            <p className="text-slate-800">{content}</p>
            <span className="block mt-2 text-xs text-slate-400">{date}</span>
          </div>

          {/* Buttons */}
          <div className="flex gap-6 text-slate-500 text-sm">
            <button className="hover:text-slate-700">👍 Like</button>
            <button className="hover:text-slate-700">💬 Reply</button>
            <button className="hover:text-slate-700">🔁 Repost</button>
          </div>
        </CardContent>
      </div>
    </Card>
  );
}

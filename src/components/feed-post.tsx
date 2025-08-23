// components/Post.tsx
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface PostProps {
  _id: string;

  user: { userName: string };

  content: string;
  date: string;
}

export function FeedPost({ user: { userName }, content, date }: PostProps) {
  return (
    <Card className="w-full max-w-xl mx-auto mb-4 rounded-2xl shadow-sm">
      <CardHeader>
        <CardTitle className="text-lg">{userName}</CardTitle>
        <span className="text-xs text-gray-500">{date}</span>
      </CardHeader>
      <CardContent>
        <p className="text-base">{content}</p>
      </CardContent>
    </Card>
  );
}

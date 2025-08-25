interface Thread {
  id: number;
  title: string;
  author: string;
}

interface ThreadItemProps {
  thread: Thread;
}

export default function ThreadItem({ thread }: ThreadItemProps) {
  return (
    <li className="p-3 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer transition">
      <p className="font-medium">{thread.title}</p>
      <span className="text-sm text-gray-500">by {thread.author}</span>
    </li>
  );
}

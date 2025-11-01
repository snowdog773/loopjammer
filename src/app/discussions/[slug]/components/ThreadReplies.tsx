import { useQuery } from "@apollo/client";
import { useEffect } from "react";
import { GET_THREADS_AS_REPLIES } from "@/graphql/queries/getThreads";
import type { ThreadItemProps } from "./ThreadItem";

interface ThreadRepliesProps {
  thread: ThreadItemProps["thread"];
  refetchTrigger: boolean; // trigger to refetch replies
}
export default function ThreadReplies({
  thread,
  refetchTrigger,
}: ThreadRepliesProps) {
  const {
    data: repliesData,
    loading: repliesLoading,
    error: repliesError,
    refetch,
  } = useQuery(GET_THREADS_AS_REPLIES, {
    variables: { threadId: thread._id },
  });

  useEffect(() => {
    refetch();
  }, [refetch, refetchTrigger]);
  return (
    <>
      {!repliesLoading &&
        !repliesError &&
        repliesData.threadsAsReplies.map((reply: any) => (
          <div
            key={reply._id}
            className="border-l-4 border-gray-200 pl-3 py-2 text-sm text-gray-700"
          >
            <p className="font-medium">{reply.user?.userName}</p>
            <p>{reply.content}</p>
            <p className="text-xs text-gray-400">
              {new Date(parseInt(reply.createdAt)).toLocaleString("en-GB")}
            </p>
          </div>
        ))}
    </>
  );
}

import { Button } from "@/components/ui/button";
import { useState } from "react";
import { useAuth0, User } from "@auth0/auth0-react";
import { useMutation, useQuery } from "@apollo/client";
import { redirect } from "next/navigation";
import UserDetails from "./UserDetails";
import ThreadReplies from "./ThreadReplies";
import { CREATE_THREAD } from "@/graphql/mutations/addThread";
import { GET_THREADS_AS_REPLIES } from "@/graphql/queries/getThreads";

export interface ThreadItemProps {
  thread: {
    _id: string;
    title: string;
    content: string;
    createdAt: string;
    categoryId: string;
    user: {
      userName: string;
      picture: string;
    } | null;
  };
}

interface ThreadProps {
  user: User | undefined;
  isAuthenticated: boolean;
  thread: ThreadItemProps["thread"];
}

export default function ThreadItem({
  thread,
  user,
  isAuthenticated,
}: ThreadProps) {
  const { loginWithRedirect } = useAuth0();
  const [createThread] = useMutation(CREATE_THREAD);

  const [showReplies, setShowReplies] = useState(false);

  const [replyText, setReplyText] = useState("");
  const [refetchTrigger, setRefetchTrigger] = useState(false);
  const handleSubmit = async () => {
    console.log(`Submitting reply:`, replyText);
    await createThread({
      variables: {
        input: {
          title: "",
          auth0Id: user?.sub,
          content: replyText,
          categoryId: thread.categoryId, // pass a real categoryId here
          replyTo: thread._id,
        },
      },
    });
    if (!replyText.trim()) return;
    setReplyText("");
    setRefetchTrigger(!refetchTrigger);
  };
  return (
    <li
      key={thread._id}
      className="p-4 border rounded-xl hover:shadow-md transition flex flex-col gap-3"
    >
      {/* Top Section: Post Info */}
      <div className="flex items-start gap-4">
        {/* Left: User Info */}
        <UserDetails thread={thread} />

        {/* Right: Content */}
        <div className="flex-1">
          <h3 className="font-semibold">{thread.title}</h3>
          <p className="mt-2 text-gray-700">{thread.content}</p>
        </div>
      </div>

      {/* Replies Toggle */}

      <button
        onClick={() => setShowReplies(!showReplies)}
        className="text-sm text-blue-600 hover:underline ml-24 text-left"
      >
        {showReplies ? "Hide replies" : `View replies`}
      </button>

      {/* Replies Section */}
      {showReplies && (
        <div className="ml-24 mt-2 flex flex-col gap-3">
          {/* Existing Replies */}
          <ThreadReplies thread={thread} refetchTrigger={refetchTrigger} />

          {/* Reply Input */}
          {isAuthenticated ? (
            <>
              <textarea
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Write a reply..."
                className="flex-1 border rounded-lg p-2 text-sm focus:outline-none focus:ring focus:ring-blue-200"
              />
              <button
                onClick={() => handleSubmit()}
                className="bg-blue-600 text-white text-sm px-3 py-1 rounded-lg hover:bg-blue-700"
              >
                Reply
              </button>
            </>
          ) : (
            <Button
              onClick={() =>
                loginWithRedirect({
                  authorizationParams: {
                    redirect_uri: `${window.location.origin}/login`,
                  },
                })
              }
            >
              Login to Reply
            </Button>
          )}
        </div>
      )}
    </li>
  );
}

// components/Feed.tsx
"use client";

import { useEffect, useState } from "react";
import { gql, useQuery } from "@apollo/client";
import { FeedPost } from "./feed-post";
import { AddPost } from "./add-post";
import { GET_FEED_POSTS } from "@/graphql/queries/getFeedPosts";

export function SocialFeed() {
  const [feedPosts, setFeedPosts] = useState([]);
  const { data, loading, error, refetch } = useQuery(GET_FEED_POSTS, {
    onCompleted: (data) => {
      setFeedPosts(data.feedPosts);
    },
    onError: (error) => {
      console.error("Error fetching feed posts:", error);
    },
  });

  useEffect(() => {
    if (data?.feedPosts) {
      setFeedPosts(data.feedPosts);
    }
  }, [data]);
  console.log("Feed Posts:", feedPosts);
  return (
    <div className="flex flex-col items-center p-4 h-screen">
      <AddPost />

      {/* Scrollable Feed Container */}
      <div className="w-full  flex-1 overflow-y-auto space-y-4 mt-4">
        {data?.feedPosts.map((post: any) => (
          <FeedPost key={post._id} {...post} />
        ))}
      </div>
    </div>
  );
}

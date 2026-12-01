// components/Feed.tsx
"use client";

import { useQuery } from "@apollo/client";
import { FeedPost } from "./feed-post";
import { AddPost } from "./add-post";
import { GET_FEED_POSTS } from "@/graphql/queries/getFeedPosts";

export function SocialFeed() {
  const { data, loading, error } = useQuery(GET_FEED_POSTS);

  if (loading) {
    return (
      <p className="rounded border border-border bg-card p-4 text-xs text-muted-foreground">
        Loading recent activity…
      </p>
    );
  }
  if (error) {
    return (
      <p className="rounded border border-destructive/40 bg-destructive/5 p-4 text-xs text-destructive">
        Could not load recent activity: {error.message}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <AddPost />
      <div className="space-y-4">
        {data?.feedPosts?.map((post: any) => (
          <FeedPost key={post._id} {...post} />
        ))}
      </div>
    </div>
  );
}

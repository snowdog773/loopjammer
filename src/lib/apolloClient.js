import { ApolloClient, InMemoryCache } from "@apollo/client";

const client = new ApolloClient({
  uri: "/api/graphql", // Use relative path with App Router
  cache: new InMemoryCache(),
});

export default client;

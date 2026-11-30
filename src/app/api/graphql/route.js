import { ApolloServer } from "@apollo/server";
import { startServerAndCreateNextHandler } from "@as-integrations/next";
import { typeDefs } from "./schema";
import { resolvers } from "./resolvers";
import { auth0SubjectFromRequest } from "./auth";

// Create a singleton Apollo Server instance and handler
const getApolloHandler = () => {
  if (!global.apolloServer) {
    console.log("Creating Apollo Server instance");
    global.apolloServer = new ApolloServer({
      typeDefs,
      resolvers,
    });
  }

  if (!global.apolloHandler) {
    console.log("Creating Apollo Handler");
    global.apolloHandler = startServerAndCreateNextHandler(global.apolloServer, {
      context: async (request) => ({
        auth0Subject: await auth0SubjectFromRequest(request),
      }),
    });
  }

  return global.apolloHandler;
};

// Get or create the handler
const handler = getApolloHandler();

export { handler as GET, handler as POST };

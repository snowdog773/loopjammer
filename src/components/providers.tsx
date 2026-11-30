"use client";

import React, { ReactNode, useMemo } from "react";
import { Auth0Provider } from "@auth0/auth0-react";
import { Provider as ReduxProvider } from "react-redux";
import { ApolloProvider } from "@apollo/client";
import { AudioProvider } from "@/contexts/AudioContext";
import { createApolloClient } from "../lib/apolloClient";
import { store } from "../store"; // Assuming you have a Redux store setup

// Children typing for the component
interface ProvidersProps {
  children: ReactNode;
}

function ApolloClientProvider({ children }: ProvidersProps) {
  const client = useMemo(() => createApolloClient(), []);

  return <ApolloProvider client={client}>{children}</ApolloProvider>;
}

const Providers: React.FC<ProvidersProps> = ({ children }) => (
  <Auth0Provider
    domain={process.env.NEXT_PUBLIC_AUTH0_DOMAIN!}
    clientId={process.env.NEXT_PUBLIC_AUTH0_CLIENT_ID!}
    authorizationParams={{
      redirect_uri:
        typeof window !== "undefined" ? window.location.origin : undefined,
    }}
    cacheLocation="localstorage"
    useRefreshTokens={true}
    useRefreshTokensFallback={true}
  >
    <ReduxProvider store={store}>
      <AudioProvider>
        <ApolloClientProvider>{children}</ApolloClientProvider>
      </AudioProvider>
    </ReduxProvider>
  </Auth0Provider>
);

export default Providers;

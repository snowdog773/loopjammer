"use client";

import React, { ReactNode, useMemo } from "react";
import { Auth0Provider, useAuth0 } from "@auth0/auth0-react";
import { Provider as ReduxProvider } from "react-redux";
import { ApolloProvider } from "@apollo/client";
import { AudioProvider } from "@/contexts/AudioContext";
import { DAW_API_AUDIENCE } from "@/lib/daw/constants";
import { createApolloClient } from "../lib/apolloClient";
import { store } from "../store"; // Assuming you have a Redux store setup

// Children typing for the component
interface ProvidersProps {
  children: ReactNode;
}

function AuthenticatedApolloProvider({ children }: ProvidersProps) {
  const { getAccessTokenSilently } = useAuth0();
  const client = useMemo(
    () => createApolloClient(getAccessTokenSilently),
    [getAccessTokenSilently]
  );

  return <ApolloProvider client={client}>{children}</ApolloProvider>;
}

const Providers: React.FC<ProvidersProps> = ({ children }) => (
  <Auth0Provider
    domain={process.env.NEXT_PUBLIC_AUTH0_DOMAIN!}
    clientId={process.env.NEXT_PUBLIC_AUTH0_CLIENT_ID!}
    authorizationParams={{
      redirect_uri:
        typeof window !== "undefined" ? window.location.origin : undefined,
      audience: DAW_API_AUDIENCE,
      scope: "openid profile email offline_access",
    }}
    cacheLocation="localstorage"
    useRefreshTokens={true}
    useRefreshTokensFallback={true}
  >
    <ReduxProvider store={store}>
      <AudioProvider>
        <AuthenticatedApolloProvider>{children}</AuthenticatedApolloProvider>
      </AudioProvider>
    </ReduxProvider>
  </Auth0Provider>
);

export default Providers;

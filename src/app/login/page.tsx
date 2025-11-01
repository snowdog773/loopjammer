"use client";

import { useAuth0 } from "@auth0/auth0-react";
import { useEffect, useState } from "react";
import { gql, useQuery, useMutation } from "@apollo/client";
import { useRouter } from "next/navigation";
import { useSelector, useDispatch } from "react-redux";
import SignupForm, { SignupFormData } from "./components/signup-form";
import LoadingScreen from "./components/loading-screen";
import RedirectScreen from "./components/redirect-screen";
import { GET_USER_BY_EMAIL } from "@/graphql/queries/getUserByEmail";
import { CREATE_USER } from "@/graphql/mutations/createUser";
import { setIsLoggedIn, setUserInfo } from "@/store/slices/userSlice";

export default function SignupPage() {
  const dispatch = useDispatch();
  const router = useRouter();
  const { isAuthenticated, isLoading, user } = useAuth0();
  const [isExistingUser, setIsExistingUser] = useState(false);
  console.log("User data:", user);
  // Query to check if user exists
  const { data, loading: queryLoading } = useQuery(GET_USER_BY_EMAIL, {
    variables: {
      email: user?.email || "",
    },
    skip: !isAuthenticated || isLoading || !user?.email,
    onCompleted: (data) => {
      console.log("data", data);
      if (data?.userByEmail) {
        console.log("Existing user found:", data.userByEmail);
        setIsExistingUser(true);
      } else {
        console.log("New user - showing form");
        setIsExistingUser(false);
      }
    },
    onError: (error) => {
      console.error("Error fetching user:", error);
      setIsExistingUser(false);
    },
  });

  // Mutation to create new user
  const [createUser, { loading: mutationLoading, error: mutationError }] =
    useMutation(CREATE_USER, {
      onCompleted: (data) => {
        console.log("User created successfully:", data.createUser);
        router.push("/");
      },
      onError: (error) => {
        console.error("Error creating user:", error);
      },
    });

  // Handle redirect for existing users
  useEffect(() => {
    if (isAuthenticated && data?.userByEmail) {
      dispatch(setIsLoggedIn(true));
      dispatch(setUserInfo(data.userByEmail));
      const redirectTimer = setTimeout(() => {
        router.push("/");
      }, 500);

      return () => clearTimeout(redirectTimer);
    }
  }, [isAuthenticated, data, router]);

  // Handle form submission
  const handleFormSubmit = async (formData: SignupFormData) => {
    try {
      const fullName = `${formData.firstName} ${formData.lastName}`;

      await createUser({
        variables: {
          name: fullName,
          userName: formData.userName,
          email: formData.email,
          title: formData.title,
          firstName: formData.firstName,
          lastName: formData.lastName,
          address1: formData.address1,
          address2: formData.address2,
          city: formData.city,
          postCode: formData.postCode,
          country: formData.country,
          phoneNumber: formData.phoneNumber,
          auth0Id: user?.sub,
          picture: user?.picture || "",
        },
      });
    } catch (error) {
      console.error("Form submission error:", error);
    }
  };

  // Loading states
  if (isLoading || queryLoading) {
    return <LoadingScreen />;
  }

  // Redirect screen for existing users
  if (isExistingUser && isAuthenticated) {
    return <RedirectScreen />;
  }

  // Show form for new users
  if (!isExistingUser && isAuthenticated && user?.email) {
    return (
      <div className="container mx-auto py-8 max-w-2xl">
        <SignupForm
          userEmail={user.email}
          onSubmit={handleFormSubmit}
          isLoading={mutationLoading}
          error={mutationError?.message || null}
        />
      </div>
    );
  }

  // Not authenticated - could redirect to login or show message
  return null;
}

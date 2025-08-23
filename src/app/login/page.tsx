"use client";

import { useAuth0 } from "@auth0/auth0-react";
import { useEffect, useState } from "react";
import { gql, useQuery, useMutation } from "@apollo/client";
import { useRouter } from "next/navigation";

import SignupForm, { SignupFormData } from "./components/signup-form";
import LoadingScreen from "./components/loading-screen";
import RedirectScreen from "./components/redirect-screen";

// GraphQL Queries and Mutations
const GET_USER_BY_EMAIL = gql`
  query GetUserByEmail($email: String!) {
    userByEmail(email: $email) {
      _id
      name
      email
    }
  }
`;

const CREATE_USER = gql`
  mutation CreateUser(
    $name: String!
    $userName: String!
    $email: String!
    $title: String
    $firstName: String
    $lastName: String
    $address1: String
    $address2: String
    $city: String
    $postCode: String
    $country: String
    $phoneNumber: String
    $auth0Id: String
  ) {
    createUser(
      name: $name
      userName: $userName
      email: $email
      title: $title
      firstName: $firstName
      lastName: $lastName
      address1: $address1
      address2: $address2
      city: $city
      postCode: $postCode
      country: $country
      phoneNumber: $phoneNumber
      auth0Id: $auth0Id
    ) {
      _id
      name
      userName
      email
      title
      firstName
      lastName
      address1
      address2
      city
      postCode
      country
      phoneNumber
      auth0Id
    }
  }
`;

export default function SignupPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading, user } = useAuth0();
  const [isExistingUser, setIsExistingUser] = useState(false);
  console.log("User data:", user);
  // Query to check if user exists
  const { data, loading: queryLoading } = useQuery(GET_USER_BY_EMAIL, {
    variables: {
      email: user?.email || "",
    },
    skip: !isAuthenticated || !user?.email,
    onCompleted: (data) => {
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

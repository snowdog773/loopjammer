import { dbConnect } from "../../../../lib/mongoose";
import { User } from "../../../../models/User";
import { userByAuth0Id } from "../services/userService";

export const userResolvers = {
  User: {
    // Add any field-level resolvers for User here if needed
  },
  Query: {
    userByEmail: async (parent, args, context) => {
      await dbConnect();
      const { email } = args;
      console.log("email", email);
      try {
        const user = await User.findOne({ email });
        return user; // Returns null if not found
      } catch (error) {
        console.error("Error finding user by email:", error);
        throw new Error("Failed to fetch user by email");
      }
    },
    userByAuth0Id: async (parent, args, context) => {
      return userByAuth0Id(parent, args, context);
    },
  },
  Mutation: {
    createUser: async (
      _parent,
      {
        name,
        userName,
        email,
        title,
        firstName,
        lastName,
        address1,
        address2,
        city,
        postCode,
        country,
        phoneNumber,
        auth0Id,
        picture,
      }
    ) => {
      await dbConnect();
      const user = await User.create({
        name,
        userName,
        email,
        title,
        firstName,
        lastName,
        address1,
        address2,
        city,
        postCode,
        country,
        phoneNumber,
        auth0Id,
        picture,
      });
      return user;
    },
  },
};

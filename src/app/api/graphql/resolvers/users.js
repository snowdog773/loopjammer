import { dbConnect } from "../../../../lib/mongoose";
import { User } from "../../../../models/User";

export const userResolvers = {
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
  },
  Mutation: {
    createUser: async (
      _parent,
      {
        name,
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
      }
    ) => {
      await dbConnect();
      const user = await User.create({
        name,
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
      });
      return user;
    },
  },
};

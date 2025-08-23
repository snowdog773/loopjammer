import { dbConnect } from "../../../../lib/mongoose";
import { User } from "../../../../models/User";

export async function userByAuth0Id(parent, args, context) {
  await dbConnect();
  const { auth0Id } = parent;
  // console.log("auth0Id", args);
  try {
    const user = await User.findOne({ auth0Id });

    return user; // Returns null if not found
  } catch (error) {
    console.error("Error finding user by auth0Id:", error);
    throw new Error("Failed to fetch user by auth0Id");
  }
}

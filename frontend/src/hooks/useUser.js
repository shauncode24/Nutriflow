import { createContext, useContext } from "react";

export const UserContext = createContext(null);

// The signed-in user. Only for pages inside RequireAuth.
export const useUser = () => useContext(UserContext);

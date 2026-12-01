import { createContext, useContext, useReducer } from 'react';

const AuthContext = createContext(null);

const saved = () => {
  try { return JSON.parse(localStorage.getItem('user')); } catch { return null; }
};

function reducer(state, action) {
  switch (action.type) {
    case 'login': return { user: action.user };
    case 'logout': return { user: null };
    default: return state;
  }
}

export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, { user: saved() });

  const login = (token, user) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    dispatch({ type: 'login', user });
  };
  const logout = () => {
    localStorage.clear();
    dispatch({ type: 'logout' });
  };

  return <AuthContext.Provider value={{ user: state.user, login, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
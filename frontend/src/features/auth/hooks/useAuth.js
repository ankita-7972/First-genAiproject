import { useContext } from "react";
import { AuthContext } from "../auth.context";
import { login, register, logout } from "../services/auth.api";

export const useAuth = ()=>{
    const context = useContext(AuthContext) 

    const { user, setUser, loading } = context


    const handleLogin = async ({ email, password }) => {
        try {
            const data = await login({ email, password })
            if (data?.user) {
                setUser(data.user)
                return { ok: true, user: data.user }
            }
            return { ok: false, message: "Login failed. Please try again." }
        } catch (error) {
            const message = error?.response?.data?.message || "Invalid email or password."
            const errors = error?.response?.data?.errors || {}
            return { ok: false, message, errors }
        }
    }



    const handleRegister = async ({username, email, password})=>{
        try{
            const data = await register({username, email, password})
            if (data?.user) {
                setUser(data.user)
                return { ok: true, user: data.user }
            }
            return { ok: false, message: "Registration failed. Please try again." }
        }catch(error){
            const message = error?.response?.data?.message || "Registration failed. Please try again."
            const errors = error?.response?.data?.errors || {}
            return { ok: false, message, errors }
        }
    }


    const handleLogout = async ()=>{
        try{
            await logout()
        }catch(error){
            console.log(error)
        }finally{
            localStorage.removeItem("token")
            sessionStorage.removeItem("token")
            setUser(null)
        }
    }

    return {user, loading, handleLogin, handleRegister, handleLogout}

}
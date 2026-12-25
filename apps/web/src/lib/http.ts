import axios from "axios";
import { apiUrl } from "../config/api";

/** For plain REST routes. Use `trpc` for our own API wherever possible: axios responses are untyped. */
export const http = axios.create({ baseURL: `${apiUrl}/v1` });

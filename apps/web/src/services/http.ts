import axios from 'axios';
import { env } from '@/config/env';

/** The API client. */
export const http = axios.create({ baseURL: env.VITE_API_BASE_URL, timeout: 15_000 });

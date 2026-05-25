import { User } from '../../models/UserModel.js';

declare global {
  namespace Express {
    export interface Request {
      user?: any;
    }
  }
}

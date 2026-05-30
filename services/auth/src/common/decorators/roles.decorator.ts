/**
 * @Roles('admin') - marks a route as requiring one of the given roles.
 *
 * It just attaches metadata to the route. The RolesGuard (roles.guard.ts) reads
 * that metadata and decides whether to allow the request. Splitting "declare
 * the requirement" (decorator) from "enforce it" (guard) is a clean pattern.
 */
import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);

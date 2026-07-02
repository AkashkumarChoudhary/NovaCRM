import { Router } from 'express';
import { companyController } from './companies.controller';
import { authenticate } from '../../middleware/authenticate';
import { validate } from '../../middleware/validate';
import { ah } from '../../lib/asyncHandler';
import { createCompanySchema, updateCompanySchema, listCompaniesQuery, idParam } from './companies.schemas';

export const companyRoutes = Router();
companyRoutes.use(authenticate);
companyRoutes.get('/', validate({ query: listCompaniesQuery }), ah(companyController.list));
companyRoutes.post('/', validate({ body: createCompanySchema }), ah(companyController.create));
companyRoutes.get('/:id', validate({ params: idParam }), ah(companyController.getById));
companyRoutes.patch('/:id', validate({ params: idParam, body: updateCompanySchema }), ah(companyController.update));
companyRoutes.delete('/:id', validate({ params: idParam }), ah(companyController.remove));

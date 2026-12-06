import { Module } from '@nestjs/common';

import { DictionariesModule } from '@/dictionaries/dictionaries.module.js';

import { EmployeeRepository } from './employee.repository.js';
import { EmployeesController } from './employees.controller.js';
import { EmployeesService } from './employees.service.js';

@Module({
    imports: [DictionariesModule],
    controllers: [EmployeesController],
    providers: [EmployeesService, EmployeeRepository],
})
export class EmployeesModule {}

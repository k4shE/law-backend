import {
    Controller, Get, Post, Patch, Delete,
    Param, Body, Query, HttpCode, HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { CreateUserDto, UpdateUserDto } from './dto/users.dto';
import { RequireAccess } from '../common/decorators/access.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('users')
@ApiBearerAuth('access-token')
@Controller('users')
export class UsersController {
    constructor(private svc: UsersService) {}

    @Get()
    @RequireAccess('user', 'read')
    @ApiOperation({ summary: 'Хэрэглэгчийн жагсаалт' })
    @ApiQuery({ name: 'search', required: false })
    findAll(@CurrentUser() user: any, @Query('search') search?: string) {
        return this.svc.findAll(user, search);
    }

    @Get(':id')
    @RequireAccess('user', 'read')
    @ApiOperation({ summary: 'Хэрэглэгчийн дэлгэрэнгүй' })
    findOne(@CurrentUser() user: any, @Param('id') id: string) {
        return this.svc.findOne(user, id);
    }

    @Post()
    @RequireAccess('user', 'create')
    @ApiOperation({ summary: 'Хэрэглэгч нэмэх' })
    create(@CurrentUser() user: any, @Body() dto: CreateUserDto) {
        return this.svc.create(user, dto);
    }

    @Patch(':id')
    @RequireAccess('user', 'update')
    @ApiOperation({ summary: 'Хэрэглэгч засах' })
    update(@CurrentUser() user: any, @Param('id') id: string, @Body() dto: UpdateUserDto) {
        return this.svc.update(user, id, dto);
    }

    @Delete(':id')
    @RequireAccess('user', 'delete')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiOperation({ summary: 'Хэрэглэгч устгах' })
    remove(@CurrentUser() user: any, @Param('id') id: string) {
        return this.svc.remove(user, id);
    }
}

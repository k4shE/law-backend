import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Query,
  Body,
  UploadedFile,
  UseInterceptors,
  HttpCode,
  HttpStatus,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery, ApiConsumes } from '@nestjs/swagger';
import { diskStorage } from 'multer';
import * as path from 'path';
import * as crypto from 'crypto';
import { AttachmentsService } from './attachments.service';
import { Public } from '../common/decorators/public.decorator';

const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');

@ApiTags('attachments')
@ApiBearerAuth('access-token')
@Controller('attachments')
export class AttachmentsController {
  constructor(private svc: AttachmentsService) {}

  @Get()
  @ApiOperation({ summary: 'Бичлэгийн хавсралт файлуудыг авах' })
  @ApiQuery({ name: 'entityId', required: true })
  @ApiQuery({ name: 'entityType', required: true })
  list(
    @Query('entityId') entityId: string,
    @Query('entityType') entityType: string,
  ) {
    if (!entityId || !entityType) {
      throw new BadRequestException('entityId болон entityType шаардлагатай');
    }
    return this.svc.list(entityId, entityType);
  }

  @Post()
  @ApiOperation({ summary: 'Файл хавсаргах' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: UPLOADS_DIR,
        filename: (_req, file, cb) => {
          // Random hex name preserves the original extension; original name
          // stored in the DB column for display.
          const ext = path.extname(file.originalname || '');
          const name = crypto.randomBytes(16).toString('hex') + ext;
          cb(null, name);
        },
      }),
      limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB
    }),
  )
  upload(
    @Body('entityId') entityId: string,
    @Body('entityType') entityType: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!entityId || !entityType) {
      throw new BadRequestException('entityId болон entityType шаардлагатай');
    }
    return this.svc.create({ entityId, entityType, file });
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Хавсралт устгах' })
  remove(@Param('id') id: string) {
    return this.svc.remove(id, UPLOADS_DIR);
  }

  /** GET /api/attachments/file/:filename — public download. */
  @Public()
  @Get('file/:filename')
  @ApiOperation({ summary: 'Файл татах' })
  download() {
    // Wired via static file serving in main.ts; this stub is here so the
    // OpenAPI doc lists the endpoint.
    return null;
  }
}

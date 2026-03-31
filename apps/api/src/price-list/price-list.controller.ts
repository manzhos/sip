import {
  Controller,
  Get,
  Param,
  Post,
  UploadedFile,
  UseInterceptors,
  BadRequestException,
} from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import { diskStorage } from 'multer'
import { extname } from 'path'
import { PriceListService } from './price-list.service'
import { UPLOAD_DIR } from './constants'

const ALLOWED_MIME = new Set([
  'text/csv',
  'text/plain',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/json',
  'application/xml',
  'text/xml',
  'application/pdf',
])

@Controller('price-lists')
export class PriceListController {
  constructor(private readonly priceListService: PriceListService) {}

  /**
   * Upload a price-list file.
   * POST /price-lists/upload
   * Content-Type: multipart/form-data, field name: "file"
   */
  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: UPLOAD_DIR,
        filename: (_req, file, cb) => {
          const unique = `${Date.now()}-${Math.random().toString(36).slice(2)}`
          cb(null, `${unique}${extname(file.originalname)}`)
        },
      }),
      fileFilter: (_req, file, cb) => {
        if (ALLOWED_MIME.has(file.mimetype)) {
          cb(null, true)
        } else {
          cb(new BadRequestException(`Unsupported file type: ${file.mimetype}`), false)
        }
      },
      limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB
    }),
  )
  async upload(@UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('File is required')
    return this.priceListService.upload(file)
  }

  /**
   * List recent price-list jobs (last 100).
   * GET /price-lists
   */
  @Get()
  list() {
    return this.priceListService.list()
  }

  /**
   * Get processing status of a single price list.
   * GET /price-lists/:id/status
   */
  @Get(':id/status')
  getStatus(@Param('id') id: string) {
    return this.priceListService.getStatus(id)
  }
}

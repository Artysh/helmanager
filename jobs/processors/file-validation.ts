import { prisma } from '../../lib/prisma';
import { validateYAML } from '../../lib/yaml/validator';
import { logger } from '../../lib/logger';

export interface FileValidationJobData {
  tenantId: string;
  fileIndexId: string;
}

/**
 * Process file validation job
 */
export async function processFileValidation(data: FileValidationJobData) {
  const { tenantId, fileIndexId } = data;

  logger.info({ tenantId, fileIndexId }, 'Starting file validation');

  // Get file index
  const fileIndex = await prisma.fileIndex.findUnique({
    where: { id: fileIndexId },
  });

  if (!fileIndex) {
    throw new Error('File index not found');
  }

  if (!fileIndex.cachedContent) {
    throw new Error('File content not cached');
  }

  try {
    // Extract filename from path
    const filename = fileIndex.path.split('/').pop() || '';

    // Validate
    const result = validateYAML(fileIndex.cachedContent, filename);

    // Determine validation status
    let status: string;
    if (!result.valid) {
      status = 'invalid';
    } else if (result.warnings.length > 0) {
      status = 'warning';
    } else {
      status = 'valid';
    }

    // Update file index
    await prisma.fileIndex.update({
      where: { id: fileIndexId },
      data: {
        validationStatus: status,
        validationErrors: {
          errors: result.errors,
          warnings: result.warnings,
        },
      },
    });

    logger.info(
      { fileIndexId, status, errors: result.errors.length, warnings: result.warnings.length },
      'File validation completed'
    );

    return {
      status,
      errors: result.errors.length,
      warnings: result.warnings.length,
    };
  } catch (error: any) {
    logger.error({ error: error.message, fileIndexId }, 'File validation failed');
    throw error;
  }
}


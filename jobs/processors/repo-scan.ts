import { prisma } from '../../lib/prisma';
import { getGitHubClient, listFiles, getFileContent } from '../../lib/github/client';
import { classifyYAML, hasHelmTemplates, parseYAML } from '../../lib/yaml/parser';
import { logger } from '../../lib/logger';

export interface RepoScanJobData {
  tenantId: string;
  repositoryId: string;
  branch?: string;
}

/**
 * Process repository scan job
 * Recursively scans repository for YAML files and indexes them
 */
export async function processRepoScan(data: RepoScanJobData) {
  const { tenantId, repositoryId, branch } = data;

  logger.info({ tenantId, repositoryId, branch }, 'Starting repository scan');

  // Get repository info
  const repository = await prisma.repository.findUnique({
    where: { id: repositoryId },
  });

  if (!repository) {
    throw new Error('Repository not found');
  }

  const scanBranch = branch || repository.defaultBranch;

  // Update repository status
  await prisma.repository.update({
    where: { id: repositoryId },
    data: {
      indexStatus: 'indexing',
    },
  });

  try {
    const octokit = await getGitHubClient(repository.credentialId);

    // Scan repository recursively
    const yamlFiles = await scanDirectory(
      repository.credentialId,
      repository.owner,
      repository.name,
      '',
      scanBranch
    );

    logger.info(
      { repositoryId, count: yamlFiles.length },
      'Found YAML files'
    );

    // Index each file
    for (const file of yamlFiles) {
      try {
        const { content, sha } = await getFileContent(
          repository.credentialId,
          repository.owner,
          repository.name,
          file.path,
          scanBranch
        );

        const parsed = parseYAML(content);
        const tags = classifyYAML(file.path, parsed.content);
        const hasTemplate = hasHelmTemplates(content);

        // Extract metadata
        let kind: string | undefined;
        let apiVersion: string | undefined;

        if (parsed.content) {
          kind = parsed.content.kind;
          apiVersion = parsed.content.apiVersion;
        }

        // Upsert file index
        const fileIndex = await prisma.fileIndex.upsert({
          where: {
            tenantId_repoId_path_branch: {
              tenantId,
              repoId: repositoryId,
              path: file.path,
              branch: scanBranch,
            },
          },
          create: {
            tenantId,
            repoId: repositoryId,
            path: file.path,
            branch: scanBranch,
            sha,
            tags,
            kind,
            apiVersion,
            size: file.size,
            hasTemplate,
            validationStatus: 'valid',
            cachedContent: content,
          },
          update: {
            sha,
            tags,
            kind,
            apiVersion,
            size: file.size,
            hasTemplate,
            cachedContent: content,
            validationStatus: 'valid',
            updatedAt: new Date(),
          },
        });

        logger.debug({ path: file.path, tags }, 'Indexed file');
      } catch (error: any) {
        logger.error(
          { error: error.message, path: file.path },
          'Failed to index file'
        );
        // Continue with other files
      }
    }

    // Update repository status
    await prisma.repository.update({
      where: { id: repositoryId },
      data: {
        indexStatus: 'completed',
        lastIndexedAt: new Date(),
      },
    });

    logger.info({ repositoryId, count: yamlFiles.length }, 'Repository scan completed');

    return {
      filesIndexed: yamlFiles.length,
    };
  } catch (error: any) {
    // Update repository status to failed
    await prisma.repository.update({
      where: { id: repositoryId },
      data: {
        indexStatus: 'failed',
      },
    });

    throw error;
  }
}

/**
 * Recursively scan directory for YAML files
 */
async function scanDirectory(
  credentialId: string,
  owner: string,
  repo: string,
  path: string,
  ref: string,
  yamlFiles: Array<{ path: string; size: number }> = []
): Promise<Array<{ path: string; size: number }>> {
  try {
    const files = await listFiles(credentialId, owner, repo, path, ref);

    for (const file of files) {
      if (file.type === 'file') {
        // Check if it's a YAML file
        if (
          file.name.endsWith('.yaml') ||
          file.name.endsWith('.yml')
        ) {
          yamlFiles.push({
            path: file.path,
            size: file.size || 0,
          });
        }
      } else if (file.type === 'dir') {
        // Recursively scan subdirectory
        await scanDirectory(
          credentialId,
          owner,
          repo,
          file.path,
          ref,
          yamlFiles
        );
      }
    }

    return yamlFiles;
  } catch (error: any) {
    logger.error(
      { error: error.message, path, owner, repo },
      'Failed to scan directory'
    );
    return yamlFiles;
  }
}


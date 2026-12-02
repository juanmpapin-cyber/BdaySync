import { createMemoryRepository } from './memoryRepository';
import { describeRepositoryContract } from './repositoryContract';

describeRepositoryContract('memoryRepository', async () => createMemoryRepository());

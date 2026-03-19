import 'dotenv/config';
import { AppDataSource } from './data-source';
import { Category } from '../modules/category/entities/category.entity';
import { SubCategory } from '../modules/sub-category/entities/sub-category.entity';
import { Product } from '../modules/product/entities/product.entity';

const CATEGORIES = [
  {
    name: 'Eletrônicos',
    description: 'Smartphones, computadores, tablets e acessórios tecnológicos',
  },
  {
    name: 'Roupas',
    description: 'Moda masculina, feminina e infantil para todas as ocasiões',
  },
  {
    name: 'Livros',
    description: 'Ficção, não-ficção, técnicos e educacionais',
  },
  {
    name: 'Casa & Cozinha',
    description: 'Móveis, eletrodomésticos e decoração para o lar',
  },
  {
    name: 'Esportes',
    description: 'Equipamentos esportivos, artigos fitness e atividades ao ar livre',
  },
];

const SUB_CATEGORIES: { category: string; name: string; description: string }[] = [
  { category: 'Eletrônicos', name: 'Smartphones', description: 'Celulares e acessórios' },
  { category: 'Eletrônicos', name: 'Notebooks', description: 'Computadores portáteis' },
  { category: 'Eletrônicos', name: 'Fones de Ouvido', description: 'Headphones e earphones' },
  { category: 'Roupas', name: 'Camisetas', description: 'Camisetas masculinas e femininas' },
  { category: 'Roupas', name: 'Calças', description: 'Calças jeans e sociais' },
  { category: 'Roupas', name: 'Tênis', description: 'Calçados esportivos e casuais' },
  { category: 'Livros', name: 'Ficção Científica', description: 'Ciência ficção e fantasia' },
  { category: 'Livros', name: 'Tecnologia', description: 'Programação, design e TI' },
  { category: 'Livros', name: 'Auto-Ajuda', description: 'Desenvolvimento pessoal e negócios' },
  { category: 'Casa & Cozinha', name: 'Panelas', description: 'Utensílios de cozinha' },
  { category: 'Casa & Cozinha', name: 'Sofás', description: 'Sofás e poltronas' },
  { category: 'Esportes', name: 'Musculação', description: 'Equipamentos para treino de força' },
  { category: 'Esportes', name: 'Corrida', description: 'Artigos para corrida e caminhada' },
];

const PRODUCTS: { name: string; description: string }[] = [
  {
    name: 'iPhone 15 Pro',
    description:
      'O mais avançado iPhone com chip A17 Pro, câmera de 48MP e design em titânio. Performance incrível para criadores de conteúdo e profissionais.',
  },
  {
    name: 'Samsung Galaxy S24 Ultra',
    description:
      'Smartphone topo de linha com S Pen integrada, câmera de 200MP e tela Dynamic AMOLED 2X de 6,8 polegadas.',
  },
  {
    name: 'MacBook Pro 14',
    description:
      'Notebook profissional com chip M3 Pro, tela Liquid Retina XDR, bateria de até 18 horas e design ultrafino em alumínio.',
  },
  {
    name: 'Dell XPS 15',
    description:
      'Notebook premium com tela OLED 4K de 15,6 polegadas, Intel Core i9 e placa NVIDIA RTX 4070. Ideal para edição de vídeo e design.',
  },
  {
    name: 'AirPods Pro 2a Geracao',
    description:
      'Fones com cancelamento ativo de ruído, modo transparência e áudio espacial personalizado. Até 30h de bateria com o estojo.',
  },
  {
    name: 'Sony WH-1000XM5',
    description:
      'Headphone over-ear premium com cancelamento de ruído líder da categoria, 30h de bateria e qualidade de som Hi-Res Audio.',
  },
  {
    name: 'Camiseta Premium 100 Algodao',
    description:
      'Camiseta de alta qualidade em algodão penteado, corte regular, disponível em diversas cores. Conforto e estilo para o dia a dia.',
  },
  {
    name: 'Calca Jeans Slim Fit',
    description:
      'Calça jeans com corte slim moderno, tecido de alta qualidade com elastano para maior mobilidade. Versátil para diversas ocasiões.',
  },
  {
    name: 'Nike Air Max 270',
    description:
      'Tênis lifestyle com câmara de ar Max 270. Amortecimento excepcional e estilo contemporâneo para uso casual e esportivo.',
  },
  {
    name: 'Clean Code Robert Martin',
    description:
      'O livro essencial de Robert C. Martin para programadores que querem escrever código limpo, legível e de fácil manutenção.',
  },
  {
    name: 'O Guia do Mochileiro das Galaxias',
    description:
      'A obra-prima de ficção científica e humor de Douglas Adams. Uma aventura intergaláctica imperdível para fãs do gênero.',
  },
  {
    name: 'Pai Rico Pai Pobre',
    description:
      'O bestseller de Robert Kiyosaki que ensina os princípios de educação financeira e investimentos de forma simples e prática.',
  },
  {
    name: 'Panela de Pressao Eletrica 6L',
    description:
      'Panela de pressão elétrica multifuncional com 12 programas, tampa de segurança e display digital. Cozinha em até 70% menos tempo.',
  },
  {
    name: 'Sofa Retratil 3 Lugares',
    description:
      'Sofá retrátil e reclinável em tecido suede, 3 lugares independentes, estrutura reforçada e almofadas anatômicas para máximo conforto.',
  },
  {
    name: 'Kit Halteres Ajustaveis 20kg',
    description:
      'Kit de halteres ajustáveis até 20kg por peça, sistema de trava rápida, ideal para treino em casa. Substitui 15 pares de halteres.',
  },
  {
    name: 'Tenis Asics Gel-Nimbus 25',
    description:
      'Tênis de corrida premium com amortecimento GEL na dianteira e traseira, cabedal respirável e solado resistente. Perfeito para longas distâncias.',
  },
];

async function seedCatalog() {
  await AppDataSource.initialize();
  console.log('Database connected');

  const categoryRepo = AppDataSource.getRepository(Category);
  const subCategoryRepo = AppDataSource.getRepository(SubCategory);
  const productRepo = AppDataSource.getRepository(Product);

  // Upsert categories
  const categoryMap = new Map<string, Category>();
  for (const { name, description } of CATEGORIES) {
    let category = await categoryRepo.findOne({ where: { name } });
    if (!category) {
      category = categoryRepo.create({ name, description });
      category = await categoryRepo.save(category);
      console.log(`Created category: ${name}`);
    } else {
      console.log(`Skipped existing category: ${name}`);
    }
    categoryMap.set(name, category);
  }

  // Upsert sub-categories
  for (const { category: categoryName, name, description } of SUB_CATEGORIES) {
    const category = categoryMap.get(categoryName)!;
    const existing = await subCategoryRepo.findOne({ where: { name, categoryId: category.id } });
    if (!existing) {
      const sub = subCategoryRepo.create({ name, description, categoryId: category.id });
      await subCategoryRepo.save(sub);
      console.log(`Created sub-category: ${name} (${categoryName})`);
    } else {
      console.log(`Skipped existing sub-category: ${name}`);
    }
  }

  // Upsert products
  for (const { name, description } of PRODUCTS) {
    const existing = await productRepo.findOne({ where: { name } });
    if (!existing) {
      const product = productRepo.create({ name, description });
      await productRepo.save(product);
      console.log(`Created product: ${name}`);
    } else {
      console.log(`Skipped existing product: ${name}`);
    }
  }

  await AppDataSource.destroy();
  console.log('\nCatalog seed completed!');
  console.log(`  Categories: ${CATEGORIES.length}`);
  console.log(`  Sub-categories: ${SUB_CATEGORIES.length}`);
  console.log(`  Products: ${PRODUCTS.length}`);
}

seedCatalog().catch((err) => {
  console.error('Catalog seed failed:', err);
  process.exit(1);
});

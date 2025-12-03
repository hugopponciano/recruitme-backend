import { drizzle } from "drizzle-orm/mysql2";
import { categories } from "./drizzle/schema.js";
import dotenv from "dotenv";

dotenv.config();

const db = drizzle(process.env.DATABASE_URL);

const initialCategories = [
  { name: "Desenvolvimento Web", slug: "desenvolvimento-web", description: "Frontend, Backend, Full Stack", icon: "code" },
  { name: "Mobile", slug: "mobile", description: "Android, iOS, React Native, Flutter", icon: "smartphone" },
  { name: "Data Science", slug: "data-science", description: "Análise de dados, Machine Learning, IA", icon: "database" },
  { name: "DevOps", slug: "devops", description: "CI/CD, Cloud, Infraestrutura", icon: "server" },
  { name: "Segurança", slug: "seguranca", description: "Cybersecurity, Ethical Hacking", icon: "shield" },
  { name: "UI/UX Design", slug: "ui-ux-design", description: "Design de interfaces e experiência do usuário", icon: "palette" },
  { name: "Banco de Dados", slug: "banco-de-dados", description: "SQL, NoSQL, Modelagem", icon: "hard-drive" },
  { name: "Gestão de Projetos", slug: "gestao-projetos", description: "Agile, Scrum, Kanban", icon: "clipboard" },
];

async function seed() {
  console.log("Iniciando seed de categorias...");
  
  for (const category of initialCategories) {
    try {
      await db.insert(categories).values(category).onDuplicateKeyUpdate({ set: { name: category.name } });
      console.log(`✓ Categoria "${category.name}" inserida`);
    } catch (error) {
      console.error(`✗ Erro ao inserir "${category.name}":`, error.message);
    }
  }
  
  console.log("Seed concluído!");
  process.exit(0);
}

seed();

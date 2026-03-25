export default function HeroSection() {
  return (
    <div className="bg-white text-gray-800 border-b border-gray-100">
      {/* Category header */}
      <div className="container mx-auto px-4 py-8 md:py-10">
        <div className="max-w-3xl">
          <h1 className="text-3xl md:text-5xl font-bold text-[#8B4513] mb-4 tracking-tight">
            Páscoa
          </h1>
          <p className="text-sm md:text-base text-gray-600 leading-relaxed max-w-2xl">
            A Páscoa é o momento perfeito para celebrar, presentear e compartilhar momentos especiais.
            Nesta categoria, você encontra uma seleção completa de chocolates pensados para surpreender
            em todos os detalhes: ovos de Páscoa e presentes exclusivos que encantam todas as idades.
            São opções ideais para tornar a data ainda mais doce, com qualidade, sabor e cuidado em cada criação.
          </p>
        </div>
      </div>
    </div>
  );
}
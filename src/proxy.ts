import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

/**
 * Protege o painel (/painel): renova a sessão do Supabase a cada acesso e manda
 * para a tela de login quem não estiver autenticado.
 */
export async function proxy(request: NextRequest) {
  let resposta = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const naTelaDeLogin = request.nextUrl.pathname.startsWith("/painel/entrar");
  if (!url || !chave) return naTelaDeLogin ? resposta : NextResponse.redirect(new URL("/painel/entrar", request.url));

  const supabase = createServerClient(url, chave, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (lista) => {
        for (const { name, value } of lista) request.cookies.set(name, value);
        resposta = NextResponse.next({ request });
        for (const { name, value, options } of lista) resposta.cookies.set(name, value, options);
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && !naTelaDeLogin) {
    const destino = new URL("/painel/entrar", request.url);
    destino.searchParams.set("volta", request.nextUrl.pathname);
    return NextResponse.redirect(destino);
  }
  if (user && naTelaDeLogin) return NextResponse.redirect(new URL("/painel", request.url));

  return resposta;
}

export const config = {
  matcher: ["/painel/:path*"],
};

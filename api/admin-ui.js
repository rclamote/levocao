const fs = require('fs');
const path = require('path');

const panel = `<div id="view-admin" class="hidden">
  <div class="max-w-3xl mx-auto px-5 py-6 view-transition">
    <div class="flex items-start justify-between gap-4 mb-4">
      <div>
        <h2 class="font-display text-xl font-bold">Painel Admin</h2>
        <p class="text-sm text-bark/55 mt-1">Tudo o que precisa da tua atenção, sem repetições.</p>
      </div>
      <div class="flex flex-col sm:flex-row items-end gap-2">
        <a data-community-link class="text-sage font-semibold text-sm" href="/pedidos?view=admin">Gerir pedidos da comunidade</a>
        <button type="button" onclick="refreshAdmin()" class="text-sage font-medium text-sm flex items-center gap-1 whitespace-nowrap">
          <i data-lucide="refresh-cw" class="w-4 h-4"></i> Atualizar tudo
        </button>
        <button type="button" onclick="showView('home')" class="text-sage font-medium text-sm flex items-center gap-1">
          <i data-lucide="arrow-left" class="w-4 h-4"></i> Voltar
        </button>
      </div>
    </div>

    <div class="grid grid-cols-3 gap-3 mb-6">
      <div class="bg-white border border-sand rounded-2xl p-4 shadow-sm">
        <p class="text-xs sm:text-sm text-bark/55">A tratar</p>
        <p id="admin-action-count" class="font-display text-2xl font-bold mt-1">0</p>
      </div>
      <div class="bg-white border border-sand rounded-2xl p-4 shadow-sm">
        <p class="text-xs sm:text-sm text-bark/55">Ativos</p>
        <p id="admin-places-count" class="font-display text-2xl font-bold mt-1">0</p>
      </div>
      <div class="bg-white border border-sand rounded-2xl p-4 shadow-sm">
        <p class="text-xs sm:text-sm text-bark/55">Com falhas</p>
        <p id="admin-incomplete-count" class="font-display text-2xl font-bold mt-1">0</p>
      </div>
    </div>

    <section class="mb-6 rounded-2xl border border-sand bg-white p-4 shadow-sm">
      <div class="mb-4">
        <h3 class="font-display text-lg font-bold">Convite para adicionar locais</h3>
        <p class="mt-1 text-sm text-bark/50">Comparação simples das duas versões do texto.</p>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full min-w-[560px] text-left text-sm">
          <thead class="text-xs uppercase tracking-wide text-bark/45">
            <tr>
              <th class="pb-2 pr-4 font-semibold">Versão</th>
              <th class="pb-2 px-3 text-right font-semibold">Apresentações</th>
              <th class="pb-2 px-3 text-right font-semibold">Cliques</th>
              <th class="pb-2 pl-3 text-right font-semibold">Locais enviados</th>
            </tr>
          </thead>
          <tbody id="admin-prompt-stats" class="divide-y divide-sand">
            <tr><td colspan="4" class="py-4 text-bark/45">A carregar resultados...</td></tr>
          </tbody>
        </table>
      </div>
    </section>

    <div class="mb-5 overflow-x-auto">
      <div class="inline-flex min-w-full rounded-2xl border border-sand bg-white p-1 shadow-sm" role="tablist" aria-label="Áreas do painel admin">
        <button id="admin-tab-action" type="button" role="tab" onclick="setAdminTab('action')" class="admin-tab flex-1 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold transition">A tratar <span id="admin-tab-action-count" class="ml-1 opacity-60">0</span></button>
        <button id="admin-tab-places" type="button" role="tab" onclick="setAdminTab('places')" class="admin-tab flex-1 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold transition">Locais ativos <span id="admin-tab-places-count" class="ml-1 opacity-60">0</span></button>
        <button id="admin-tab-explorers" type="button" role="tab" onclick="setAdminTab('explorers')" class="admin-tab flex-1 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold transition">Exploradores <span id="admin-tab-explorers-count" class="ml-1 opacity-60">0</span></button>
        <button id="admin-tab-whatsapp" type="button" role="tab" onclick="setAdminTab('whatsapp')" class="admin-tab flex-1 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold transition">WhatsApp</button>
        <button id="admin-tab-quality" type="button" role="tab" onclick="setAdminTab('quality')" class="admin-tab flex-1 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold transition">Qualidade <span id="admin-tab-quality-count" class="ml-1 opacity-60">0</span></button>
      </div>
    </div>

    <div class="sticky top-2 z-30 mb-5 grid sm:grid-cols-2 gap-3 rounded-2xl border border-sand bg-cream/95 p-2 shadow-sm backdrop-blur">
      <input id="admin-search" type="text" placeholder="Procurar por nome ou cidade..." class="w-full px-4 py-3 rounded-2xl border border-sand bg-white outline-none focus:border-sage transition shadow-sm" oninput="handleAdminSearch()" />
      <select id="admin-category-filter" class="w-full px-4 py-3 rounded-2xl border border-sand bg-white outline-none focus:border-sage transition shadow-sm" onchange="handleAdminCategoryFilter()">
        <option value="">Todas as categorias</option>
        <option value="Comer & Beber">Comer & Beber</option>
        <option value="Praia">Praias</option>
        <option value="Alojamento">Alojamentos</option>
        <option value="Espaços comerciais">Espaços comerciais</option>
        <option value="Soltar o cão">Soltar o cão</option>
        <option value="Passear com o cão">Passear com o cão</option>
        <option value="Experiências">Experiências</option>
      </select>
    </div>

    <section id="admin-panel-action" role="tabpanel" class="admin-panel space-y-6">
    <div class="bg-white border border-sand rounded-2xl p-4 shadow-sm">
      <div class="flex items-center justify-between gap-3 mb-3">
        <div>
          <h3 class="font-display text-lg font-bold">Alterações comunicadas</h3>
          <p class="text-sm text-bark/50 mt-1">Avisos da comunidade que ainda precisam de verificação.</p>
        </div>
        <span id="admin-change-reports-count" class="rounded-full bg-sand px-3 py-1 text-sm font-bold text-bark">0</span>
      </div>
      <div id="admin-change-reports" class="space-y-3"></div>
      <p id="admin-change-reports-empty" class="hidden text-sm text-bark/50 py-5 text-center">Não há alterações por verificar.</p>
    </div>

    <div class="bg-white border border-sand rounded-2xl p-4 shadow-sm">
      <div class="flex items-center justify-between gap-3 mb-3">
        <h3 class="font-display text-lg font-bold">Sugestões pendentes</h3>
        <span id="admin-pending-count" class="rounded-full bg-sand px-3 py-1 text-sm font-bold text-bark">0</span>
      </div>
      <div id="admin-suggestions" class="space-y-3"></div>
      <p id="admin-empty" class="hidden text-sm text-bark/50 py-6 text-center">Não há sugestões pendentes neste momento.</p>
    </div>
    </section>

    <section id="admin-panel-quality" role="tabpanel" class="admin-panel hidden">
    <div class="bg-[#FFF8EE] border border-[#E8D9BB] rounded-2xl p-4 shadow-sm">
      <div class="flex items-center justify-between gap-3 mb-3">
        <div>
          <h3 class="font-display text-lg font-bold">Locais incompletos</h3>
          <p class="text-sm text-bark/55 mt-1">Sem zona completa e/ou coordenadas.</p>
        </div>
      </div>
      <div id="admin-incomplete-places" class="space-y-3"></div>
      <p id="admin-incomplete-empty" class="hidden text-sm text-bark/50 py-6 text-center">Todos os locais ativos já têm zona completa e coordenadas.</p>
    </div>
    </section>


    <section id="admin-panel-whatsapp" role="tabpanel" class="admin-panel hidden">
      <div class="bg-white border border-sand rounded-2xl p-4 shadow-sm">
        <h3 class="font-display text-lg font-bold">Contactos WhatsApp</h3>
        <p class="text-sm text-bark/55 mt-1">Atualiza ao guardar um contacto e ao abrir este separador. Os cliques não garantem mensagens ou reservas.</p>
        <div class="flex flex-wrap gap-3 my-4">
          <input id="admin-wa-search" aria-label="Pesquisar contactos WhatsApp" placeholder="Pesquisar local ou concelho" oninput="renderWhatsAppTable()" class="border border-sand rounded-xl px-3 py-2">
          <select id="admin-wa-sort" aria-label="Ordenar contactos WhatsApp" onchange="renderWhatsAppTable()" class="border border-sand rounded-xl px-3 py-2">
            <option value="clicks_30d">Mais cliques em 30 dias</option><option value="clicks_total">Mais cliques totais</option><option value="name">Nome A–Z</option>
          </select>
          <button type="button" onclick="loadWhatsAppTable()" class="text-sage font-semibold px-3 py-2">Atualizar</button>
        </div>
        <p id="admin-wa-summary" role="status" class="text-sm text-bark/55 mb-3"></p>
        <div class="overflow-x-auto">
          <table class="w-full text-sm text-left">
            <thead><tr class="border-b border-sand"><th class="p-3">Local</th><th class="p-3">Concelho</th><th class="p-3">WhatsApp</th><th class="p-3">Estado do botão</th><th class="p-3 text-right">Cliques · 30 dias</th><th class="p-3 text-right">Cliques totais</th></tr></thead>
            <tbody id="admin-wa-rows"></tbody>
          </table>
        </div>
      </div>
    </section>

    <section id="admin-panel-explorers" role="tabpanel" class="admin-panel hidden">
      <div class="bg-white border border-sand rounded-2xl p-4 shadow-sm">
        <div class="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <h3 class="font-display text-lg font-bold">Cães Exploradores</h3>
            <p class="text-sm text-bark/55 mt-1">Todos os perfis criados, incluindo os privados. Informação visível apenas para o Admin.</p>
          </div>
          <button type="button" onclick="loadAdminDogExplorers()" class="text-sm text-sage font-semibold">Atualizar</button>
        </div>
        <div class="grid grid-cols-3 gap-2 mb-4">
          <div class="rounded-xl bg-sand/50 p-3"><p class="text-xs text-bark/60">Total</p><p id="admin-explorers-total" class="font-display text-xl font-bold">—</p></div>
          <div class="rounded-xl bg-sand/50 p-3"><p class="text-xs text-bark/60">Públicos</p><p id="admin-explorers-public" class="font-display text-xl font-bold">—</p></div>
          <div class="rounded-xl bg-sand/50 p-3"><p class="text-xs text-bark/60">Privados</p><p id="admin-explorers-private" class="font-display text-xl font-bold">—</p></div>
        </div>
        <input id="admin-explorers-search" type="search" aria-label="Pesquisar Exploradores" placeholder="Pesquisar pelo nome do cão..." oninput="renderAdminDogExplorers()" class="mb-4 w-full rounded-xl border border-sand bg-white px-3 py-2.5 outline-none focus:border-sage" />
        <p id="admin-explorers-status" role="status" class="text-sm text-bark/55 mb-3">Abre este separador para carregar os perfis.</p>
        <div id="admin-explorers-list" class="grid gap-3 sm:grid-cols-2"></div>
        <div id="admin-explorer-detail" class="mt-5 hidden rounded-2xl border border-sage/20 bg-sage/5 p-4" aria-live="polite"></div>
      </div>
    </section>

    <section id="admin-panel-places" role="tabpanel" class="admin-panel hidden">
    <div class="bg-white border border-sand rounded-2xl p-4 shadow-sm">
      <div class="flex items-center justify-between gap-3 mb-3">
        <h3 class="font-display text-lg font-bold">Locais ativos</h3>
      </div>
      <div id="admin-places" class="space-y-3"></div>
      <p id="admin-places-empty" class="hidden text-sm text-bark/50 py-6 text-center">Não há locais ativos.</p>
    </div>
    </section>
  </div>
</div>`;
const editor = `<div id="edit-place-modal" class="hidden fixed inset-0 z-[80] bg-black/40 p-4">
      <div class="max-w-2xl mx-auto bg-cream rounded-3xl border border-sand shadow-xl mt-8 max-h-[90vh] overflow-y-auto">
        <div class="p-5 border-b border-sand flex items-center justify-between">
          <div>
            <h3 class="font-display text-xl font-bold">Editar local</h3>
            <p class="text-sm text-bark/55">Atualiza a informação do local ativo.</p>
          </div>
          <button type="button" onclick="closeEditPlaceModal()" class="p-2 rounded-full hover:bg-sand transition">
            <i data-lucide="x" class="w-5 h-5"></i>
          </button>
        </div>

        <form id="edit-place-form" class="p-5 space-y-4">
          <input type="hidden" id="edit-place-id" />
          <input type="hidden" id="edit-source" value="place" />
          <details id="edit-contribution-history" class="hidden rounded-2xl border border-sand bg-sand/30 p-4">
            <summary class="cursor-pointer text-sm font-semibold text-sage">Histórico de contactos privados</summary>
            <p class="mt-2 text-xs text-bark/65">Visível apenas à conta responsável por tratar as contribuições. Nunca aparece na ficha pública.</p>
            <div id="edit-contribution-history-content" class="mt-2 text-sm text-bark/75" aria-live="polite"></div>
          </details>

          <div>
            <label for="edit-name" class="block text-sm font-medium mb-1">Nome do local</label>
            <input id="edit-name" type="text" required class="w-full px-4 py-3 rounded-xl border border-sand bg-white outline-none focus:border-sage transition" />
          </div>

          <div>
            <label for="edit-district" class="block text-sm font-medium mb-1">Distrito</label>
            <input id="edit-district" type="text" required class="w-full px-4 py-3 rounded-xl border border-sand bg-white outline-none focus:border-sage transition" />
          </div>

          <div>
            <label for="edit-municipality" class="block text-sm font-medium mb-1">Concelho</label>
            <input id="edit-municipality" type="text" required class="w-full px-4 py-3 rounded-xl border border-sand bg-white outline-none focus:border-sage transition" />
          </div>

          <div>
            <label for="edit-locality" class="block text-sm font-medium mb-1">Localidade</label>
            <input id="edit-locality" type="text" class="w-full px-4 py-3 rounded-xl border border-sand bg-white outline-none focus:border-sage transition" />
          </div>

          <div>
            <label for="edit-city" class="block text-sm font-medium mb-1">Cidade</label>
            <input id="edit-city" type="text" required class="w-full px-4 py-3 rounded-xl border border-sand bg-white outline-none focus:border-sage transition" />
          </div>

          <div>
            <div class="flex items-center justify-between gap-3 mb-1">
              <label for="edit-address" class="block text-sm font-medium">Morada ou zona</label>
              <button
                type="button"
                onclick="openEditAddressInMaps()"
                class="inline-flex items-center gap-1 text-xs text-sage font-semibold hover:underline"
              >
                <i data-lucide="external-link" class="w-3.5 h-3.5"></i>
                Abrir no Google Maps
              </button>
            </div>
            <input id="edit-address" type="text" class="w-full px-4 py-3 rounded-xl border border-sand bg-white outline-none focus:border-sage transition" />
          </div>

          <div>
            <div class="flex items-center justify-between gap-3 mb-1">
              <label for="edit-google-place-id" class="block text-sm font-medium">Google Place ID</label>
              <button
                type="button"
                onclick="openEditGooglePlaceIdInMaps()"
                class="inline-flex items-center gap-1 text-xs text-sage font-semibold hover:underline"
              >
                <i data-lucide="external-link" class="w-3.5 h-3.5"></i>
                Testar no Google Maps
              </button>
            </div>
            <input
              id="edit-google-place-id"
              type="text"
              autocomplete="off"
              spellcheck="false"
              class="w-full px-4 py-3 rounded-xl border border-sand bg-white font-mono text-sm outline-none focus:border-sage transition"
              placeholder="Ex: ChIJ..."
            />
            <p class="text-xs text-bark/45 mt-1">Podes introduzir, corrigir ou apagar o identificador manualmente.</p>
          </div>

          <div>
            <label for="edit-coordinates-paste" class="block text-sm font-medium mb-1">Colar coordenadas do Google Maps</label>
            <input
              id="edit-coordinates-paste"
              type="text"
              inputmode="decimal"
              class="w-full px-4 py-3 rounded-xl border border-sand bg-white outline-none focus:border-sage transition"
              placeholder="Ex: 37.11593148398241, -8.529349471164549"
              oninput="handleCoordinatesPasteInput()"
              onpaste="setTimeout(handleCoordinatesPasteInput, 0)"
            />
            <p id="edit-coordinates-help" class="text-xs text-bark/45 mt-1">
              Cola aqui as duas coordenadas copiadas do Google Maps. O site preenche latitude e longitude automaticamente.
            </p>
          </div>

          <div class="grid sm:grid-cols-2 gap-3">
            <div>
              <label for="edit-latitude" class="block text-sm font-medium mb-1">Latitude</label>
              <input id="edit-latitude" type="number" step="any" inputmode="decimal" class="w-full px-4 py-3 rounded-xl border border-sand bg-white outline-none focus:border-sage transition" placeholder="Ex: 37.1362" />
            </div>
            <div>
              <label for="edit-longitude" class="block text-sm font-medium mb-1">Longitude</label>
              <input id="edit-longitude" type="number" step="any" inputmode="decimal" class="w-full px-4 py-3 rounded-xl border border-sand bg-white outline-none focus:border-sage transition" placeholder="Ex: -8.5371" />
            </div>
          </div>

          <p class="text-xs text-bark/45 -mt-2">
            Para o futuro “Perto de mim”. O botão do Google Maps abre a morada; depois copia as coordenadas e cola no campo acima.
          </p>

          <div>
            <label for="edit-type" class="block text-sm font-medium mb-1">Categoria</label>
            <select id="edit-type" class="w-full px-4 py-3 rounded-xl border border-sand bg-white outline-none focus:border-sage transition">
              <option>Comer & Beber</option>
              <option>Praia</option>
              <option>Alojamento</option>
              <option>Espaços comerciais</option>
              <option>Soltar o cão</option>
              <option>Passear com o cão</option>
              <option>Experiências</option>
            </select>
          </div>

          <div>
            <label for="edit-dog-status" class="block text-sm font-medium mb-1">Estado do local</label>
            <select id="edit-dog-status" class="w-full px-4 py-3 rounded-xl border border-sand bg-white outline-none focus:border-sage transition">
              <option value="yes">✅ Aceita cães</option>
              <option value="maybe">⚠️ Com restrições</option>
              <option value="no">❌ Não aceita cães</option>
            </select>
          </div>


          <div class="rounded-2xl border border-sand bg-sand/35 p-4">
            <label class="flex items-start gap-3 cursor-pointer">
              <input id="edit-establishment-confirmed" type="checkbox" class="mt-1 h-4 w-4 accent-[#5B7553]" onchange="toggleEstablishmentConfirmationDate()" />
              <span>
                <strong class="block text-sm text-bark">Informação confirmada pelo estabelecimento</strong>
                <span class="block text-xs text-bark/50 mt-1">Assinala apenas depois de o próprio espaço confirmar as condições.</span>
              </span>
            </label>
            <div id="edit-establishment-date-wrap" class="hidden mt-3">
              <label for="edit-establishment-confirmed-at" class="block text-sm font-medium mb-1">Data da confirmação</label>
              <input id="edit-establishment-confirmed-at" type="date" class="w-full px-4 py-3 rounded-xl border border-sand bg-white outline-none focus:border-sage transition" />
            </div>
          </div>

          <div>
            <label for="edit-description" class="block text-sm font-medium mb-1">Descrição</label>
            <textarea id="edit-description" rows="3" class="w-full px-4 py-3 rounded-xl border border-sand bg-white outline-none focus:border-sage transition resize-none"></textarea>
          </div>

          <div>
            <label for="edit-notes" class="block text-sm font-medium mb-1">Notas</label>
            <textarea id="edit-notes" rows="3" class="w-full px-4 py-3 rounded-xl border border-sand bg-white outline-none focus:border-sage transition resize-none"></textarea>
          </div>

          <div>
            <label for="edit-website" class="block text-sm font-medium mb-1">Website</label>
            <input id="edit-website" type="url" class="w-full px-4 py-3 rounded-xl border border-sand bg-white outline-none focus:border-sage transition" />
          </div>

          <section id="edit-whatsapp-section" class="rounded-2xl border border-sage/25 bg-sage/5 p-4 space-y-4">
            <div class="flex items-start justify-between gap-3">
              <div>
                <p class="font-display text-lg font-bold text-bark">Contacto WhatsApp</p>
                <p class="mt-1 text-xs text-bark/55">Piloto para os primeiros negócios. O contacto só aparece no site enquanto estiver ativo.</p>
              </div>
              <span id="edit-whatsapp-status" class="rounded-full bg-white px-3 py-1 text-xs font-semibold text-bark/55 ring-1 ring-sand">Sem contacto</span>
            </div>

            <label class="flex items-start gap-3 cursor-pointer">
              <input id="edit-whatsapp-enabled" type="checkbox" class="mt-1 h-4 w-4 accent-[#5B7553]" />
              <span>
                <strong class="block text-sm text-bark">Mostrar botão na página do local</strong>
                <span class="block text-xs text-bark/50 mt-1">Ativa apenas depois de o negócio autorizar a publicação do contacto.</span>
              </span>
            </label>

            <div>
              <label for="edit-whatsapp-number" class="block text-sm font-medium mb-1">Número de WhatsApp</label>
              <input id="edit-whatsapp-number" type="tel" inputmode="tel" autocomplete="off" class="w-full px-4 py-3 rounded-xl border border-sand bg-white outline-none focus:border-sage transition" placeholder="Ex: +351 912 345 678" />
              <p class="mt-1 text-xs text-bark/45">Para números portugueses, podes escrever apenas os 9 algarismos.</p>
            </div>

            <div class="grid gap-3 sm:grid-cols-3">
              <div>
                <label for="edit-whatsapp-access-type" class="block text-sm font-medium mb-1">Tipo de acesso</label>
                <select id="edit-whatsapp-access-type" class="w-full px-3 py-3 rounded-xl border border-sand bg-white outline-none focus:border-sage transition text-sm">
                  <option value="pilot">Piloto gratuito</option>
                  <option value="gift">Oferta</option>
                  <option value="paid">Pago</option>
                </select>
              </div>
              <div>
                <label for="edit-whatsapp-active-from" class="block text-sm font-medium mb-1">Início</label>
                <input id="edit-whatsapp-active-from" type="date" class="w-full px-3 py-3 rounded-xl border border-sand bg-white outline-none focus:border-sage transition text-sm" />
              </div>
              <div>
                <label for="edit-whatsapp-active-until" class="block text-sm font-medium mb-1">Fim opcional</label>
                <input id="edit-whatsapp-active-until" type="date" class="w-full px-3 py-3 rounded-xl border border-sand bg-white outline-none focus:border-sage transition text-sm" />
              </div>
            </div>

            <div id="edit-whatsapp-stats" class="rounded-xl bg-white px-4 py-3 text-sm text-bark/65 ring-1 ring-sand">
              Ainda não existem cliques registados.
            </div>
            <p id="edit-whatsapp-error" class="hidden text-sm font-medium text-red-600"></p>
          </section>

          <div>
            <label for="edit-emoji" class="block text-sm font-medium mb-1">Emoji</label>
            <input id="edit-emoji" type="text" maxlength="4" class="w-full px-4 py-3 rounded-xl border border-sand bg-white outline-none focus:border-sage transition" />
          </div>

          <div>
            <label for="edit-photo-file" class="block text-sm font-medium mb-1">Foto do local</label>
            <div id="edit-photo-preview" class="photo-preview-box mb-3">
              <span>Sem foto</span>
            </div>
            <input id="edit-photo-url" type="hidden" />
            <input
              id="edit-photo-file"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              class="w-full px-4 py-3 rounded-xl border border-sand bg-white outline-none focus:border-sage transition"
              onchange="previewEditPhotoFile()"
            />
            <p class="text-xs text-bark/45 mt-1">
              Prepara a imagem no Photoshop em formato panorâmico, idealmente perto de 2100×900 px. Será usada no card e no detalhe.
            </p>
            <button type="button" onclick="removeEditPhoto()" class="mt-2 text-xs text-bark/55 font-semibold hover:text-red-600">
              Remover foto
            </button>
          </div>

          <div>
            <p class="block text-sm font-medium mb-1">Condições úteis</p>
            <p class="text-xs text-bark/45 mb-3">Escolhe só o que tens a certeza. O resto pode ficar nas notas.</p>
            <div id="edit-features" class="feature-groups"></div>
          </div>
          <div id="edit-lodging-policy" class="hidden rounded-xl border border-sand p-3 space-y-3"></div>

          <div class="flex flex-col sm:flex-row gap-3 pt-2">
            <button type="submit" class="flex-1 bg-sage text-cream font-semibold py-3 rounded-full shadow-md hover:bg-moss transition active:scale-95">
              Guardar alterações
            </button>
            <button type="button" onclick="closeEditPlaceModal()" class="flex-1 bg-white text-sage font-semibold py-3 rounded-full border border-sage hover:bg-sand transition">
              Cancelar
            </button>
          </div>
        </form>
      </div>
    </div>`;

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).end();
  }
  const authorization = req.headers.authorization;
  if (typeof authorization !== 'string' || !/^Bearer [A-Za-z0-9._-]+$/.test(authorization)) return res.status(401).end();

  try {
    const html = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');
    const url = process.env.SUPABASE_URL || html.match(/const\s+SUPABASE_URL\s*=\s*['"]([^'"]+)['"]/)?.[1];
    const apikey = process.env.SUPABASE_ANON_KEY || html.match(/const\s+SUPABASE_ANON_KEY\s*=\s*['"]([^'"]+)['"]/)?.[1];
    if (!url || !apikey) return res.status(503).end();

    const response = await fetch(new URL('/auth/v1/user', url), {
      headers: { apikey, Authorization: authorization },
      signal: AbortSignal.timeout(4500)
    });
    if (response.status === 401 || response.status === 403) return res.status(401).end();
    if (!response.ok) return res.status(503).end();
    const user = await response.json();
    if (user.app_metadata?.role !== 'admin') return res.status(403).end();

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return res.status(200).end(JSON.stringify({ panel, editor }));
  } catch (error) {
    console.error('Admin UI unavailable:', error.message);
    return res.status(503).end();
  }
};

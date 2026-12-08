// BMH · TEMPORÁRIO (08/12/2026), snippet 9 do Code Snippets, DESLIGADO depois do uso.
// Usado uma vez para duas mudanças no LiteSpeed Cache, gravadas pelo próprio plugin (que reescreve o .htaccess):
//  1. "Drop Query String" (cache-drop_qs): era ["fbclid","gclid","utm*","_ga"]; passou a ter também gad_source,
//     gad_campaignid, gbraid, wbraid, gclsrc, dclid, srsltid, msclkid, ttclid, igshid, mc_cid, mc_eid. Motivo: todo
//     clique de anúncio do Google chega com gad_source/gad_campaignid/gbraid, que mudavam a chave do cache, e a home era
//     montada do zero pelo PHP a cada clique (0,3 a 0,4 s no servidor, mais no 4G).
//  2. "Cache REST API" (cache-rest): era ligado ("1"); passou a desligado. Motivo: o LiteSpeed guardava a resposta da API
//     pedida com a senha de aplicativo do administrador e a entregava a qualquer visitante sem login (vazamento).
// Para voltar atrás: ligar o snippet 9, POST /wp-json/bmh/v1/cache-parametros {"lista":["fbclid","gclid","utm*","_ga"]}
// e {"cache_rest":true} (não recomendado), limpar o cache e desligar o snippet. Cópias em dados/copias-site-2026-12-08/.
add_action( 'rest_api_init', function () {
	register_rest_route( 'bmh/v1', '/cache-parametros', array(
		'methods'             => array( 'GET', 'POST' ),
		'permission_callback' => function () { return current_user_can( 'manage_options' ); },
		'callback'            => function ( $pedido ) {
			$atual = get_option( 'litespeed.conf.cache-drop_qs' );
			$rest  = get_option( 'litespeed.conf.cache-rest' );
			if ( 'POST' !== $pedido->get_method() ) {
				return array( 'atual' => $atual, 'cache_rest' => $rest, 'conf' => class_exists( '\LiteSpeed\Conf' ) ? 'ok' : 'ausente' );
			}
			if ( null !== $pedido->get_param( 'cache_rest' ) ) {
				\LiteSpeed\Conf::cls()->update_confs( array( 'cache-rest' => (bool) $pedido->get_param( 'cache_rest' ) ) );
				return array( 'cache_rest_antes' => $rest, 'cache_rest_depois' => get_option( 'litespeed.conf.cache-rest' ) );
			}
			$lista = array_values( array_filter( array_map( 'sanitize_text_field', (array) $pedido->get_param( 'lista' ) ) ) );
			if ( count( $lista ) < 3 || ! class_exists( '\LiteSpeed\Conf' ) ) {
				return new WP_Error( 'bmh_recusa', 'lista curta ou LiteSpeed ausente', array( 'status' => 400 ) );
			}
			try {
				\LiteSpeed\Conf::cls()->update_confs( array( 'cache-drop_qs' => $lista ) );
			} catch ( \Throwable $e ) {
				return new WP_Error( 'bmh_erro', $e->getMessage(), array( 'status' => 500 ) );
			}
			return array( 'antes' => $atual, 'depois' => get_option( 'litespeed.conf.cache-drop_qs' ) );
		},
	) );
} );

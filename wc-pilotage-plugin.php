<?php

/**
 * Plugin Name: WooCommerce pilotage
 * Description: Pilotage des commandes WooCommerce
 * Version: 1.0.0
 * Requires at least: 6.6
 * Text Domain: wc-pilotage
 * Requires Plugins: woocommerce
 */

defined('ABSPATH') || exit;


/**
 * Creates a new Media subpage and set the HTML for it.
 */
function wc_pilotage_plugin_admin_menu()
{
    add_dashboard_page(
        __('Pilotage', 'wc-pilotage-plugin'),
        __('Pilotage', 'wc-pilotage-plugin'),
        'manage_options',
        'manage-wc-pilotage-plugin',
        function () {
            printf(
                '<div id="wc-pilotage-plugin"></div>'
            );
        }
    );
}


/**
 * Enqueues JS and CSS files for our custom Media subsection page.
 *
 * @param string $hook_suffix The current admin page.
 */
function wc_pilotage_plugin_enqueue_scripts($hook_suffix)
{
    // Load only on ?page=add-media-from-third-party-service.
    if ('dashboard_page_manage-wc-pilotage-plugin' !== $hook_suffix) {
        return;
    }

    $dir = plugin_dir_path(__FILE__);
    $url = plugin_dir_url(__FILE__);

    $asset_file = $dir . 'build/index.asset.php';

    if (!file_exists($asset_file)) {
        return;
    }

    $asset = include $asset_file;

    wp_enqueue_script(
        'wc-pilotage-plugin-script',
        $url . 'build/index.js',
        $asset['dependencies'],
        $asset['version'],
        array('in_footer' => true)
    );

    wp_enqueue_style(
        'wc-pilotage-plugin-styles',
        $url . 'build/style-index.css',
        array('wp-components'),
        $asset['version']
    );
}

add_action('admin_menu', 'wc_pilotage_plugin_admin_menu');
add_action('admin_enqueue_scripts', 'wc_pilotage_plugin_enqueue_scripts');


const PRINTING_TIME_KEY = "_printing_time";
add_action('woocommerce_product_after_variable_attributes', 'add_custom_variation_field', 10, 3);
add_action('woocommerce_save_product_variation', 'save_custom_variation_field', 10, 2);
add_action('woocommerce_product_options_general_product_data', 'add_custom_field');
add_action('woocommerce_process_product_meta', 'save_custom_field', 10, 2);

function add_custom_variation_field($loop, $variation_data, $variation)
{
    $variation_product = wc_get_product($variation->ID);

    woocommerce_wp_text_input(
        array(
            'id' => PRINTING_TIME_KEY . '[' . $loop . ']',
            'label' => __('Temps d\'impression (min)', 'woo_product_field'),
            'wrapper_class' => 'form-row form-row-full',
            'value' => $variation_product->get_meta(PRINTING_TIME_KEY)
        )
    );
}

function save_custom_variation_field($variation_id, $i)
{
    if (isset($_POST[PRINTING_TIME_KEY][$i])) {
        $variation_product = wc_get_product($variation_id);
        $variation_product->update_meta_data(PRINTING_TIME_KEY, sanitize_text_field($_POST[PRINTING_TIME_KEY][$i]));
        $variation_product->save_meta_data();
    }
}

function add_custom_field()
{
    global $product_object;
    woocommerce_wp_text_input(
        array(
            'id' => PRINTING_TIME_KEY,
            'label' => __('Temps d\'impression (min)', 'woo_product_field'),
            'description' => __('Temps d\'impression du produit', 'woo_product_field'),
            'desc_tip' => true,
            'wrapper_class' => 'form-row form-row-full show-if-simple',
            'value' => $product_object->get_meta(PRINTING_TIME_KEY)
        )
    );
}

function save_custom_field($post_id, $post)
{
    if (isset($_POST[PRINTING_TIME_KEY])) {
        $product = wc_get_product(intval($post_id));
        $product->update_meta_data(PRINTING_TIME_KEY, sanitize_text_field($_POST[PRINTING_TIME_KEY]));
        $product->save_meta_data();
    }
}

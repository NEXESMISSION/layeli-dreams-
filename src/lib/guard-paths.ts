/** Les adresses que seuls les robots malveillants demandent : WordPress, fichiers de mots de passe, vieux serveurs. Rien de tout ça n'existe ici. (Lu par src/proxy.ts : aucun import.) */
export const PROBE =
  /^\/+(?:wp-|wordpress|wp\/|xmlrpc|phpmyadmin|phpinfo|pma\/|myadmin|\.env|\.git|\.aws|\.ssh|\.svn|\.vscode|\.docker|cgi-bin|vendor\/|administrator|server-status|actuator|_ignition|telescope|solr|owa\/|boaform|hnap1|etc\/passwd|\.\.)|\.(?:php\d?|aspx?|jsp|cgi|sql|bak|env|ini|yml|pem)$/i;

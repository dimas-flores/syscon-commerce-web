<?php
@unlink('/tmp/backup.sqlite');
$db = new PDO('sqlite:/data/syscon.sqlite');
$db->exec("VACUUM INTO '/tmp/backup.sqlite'");
echo filesize('/tmp/backup.sqlite'), " bytes\n";

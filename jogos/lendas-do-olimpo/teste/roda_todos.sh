# bateria completa, 3 de cada vez, cada teste com o próprio registro
cd "$(dirname "$0")"   # rodar na pasta de testes, com os scripts do jogo copiados para cá e o mock em node_modules/@minecraft
um() { f=$1; out=$(timeout 900 node $f 2>&1); code=$?; res=$(echo "$out" | grep -E "[0-9]+ ok" | tail -1); nf=$(echo "$out" | grep -c "FALHOU"); echo "$f EXIT=$code falhou=$nf :: $res"; if [ $code -ne 0 ] || [ $nf -ne 0 ]; then echo "$out" | grep -E "FALHOU|Error|error" | head -8; fi; }
export -f um
(echo test.mjs; ls test_*.mjs | grep -v dbg) | xargs -P 4 -I{} bash -c 'um {}'
echo FIM

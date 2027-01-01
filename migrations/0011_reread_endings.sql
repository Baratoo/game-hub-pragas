-- Campanhas lidas pela regra antiga (D-038): voltam à fila para serem lidas pela nova. Nada é apagado:
-- o que já se sabia vale até a nova leitura.
UPDATE game_details SET endings_checked_at = NULL
WHERE app_id IN (
  -- Lista conferida.
  620, 91310, 211820, 298110, 356190, 361420, 812140, 976310, 990080, 1151640, 1174180, 1259420,
  1313140, 1593500, 1623730, 1817070, 1817190, 1903340, 2215430, 2322010, 2420110, 2807960, 3321460,
  3768760,
  -- Contavam por engano: Team Fortress 2, Rocket League e DiRT Rally.
  440, 252950, 310560
);

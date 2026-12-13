-- Homepage restyle notes can carry more detail now that a Conductor agent
-- designs each page from the note. Widening a VARCHAR keeps every row.
ALTER TABLE `RainbowPageRequest` MODIFY `note` VARCHAR(2000) NOT NULL;

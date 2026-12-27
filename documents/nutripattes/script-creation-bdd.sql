create database Nutripattes;
use Nutripattes;

CREATE TABLE convocation(
   id_convocation INT AUTO_INCREMENT,
   confirmation_convocation BOOLEAN,
   PRIMARY KEY(id_convocation)
);

CREATE TABLE aliments(
   id_aliment INT AUTO_INCREMENT,
   libelle_aliment VARCHAR(50),
   valeur_calorique INT,
   taux_glucides DECIMAL(5,2),
   taux_lipides DECIMAL(5,2),
   taux_protides DECIMAL(5,2),
   PRIMARY KEY(id_aliment)
);

CREATE TABLE categories_regimes(
   id_categorie_regime INT AUTO_INCREMENT,
   libellé VARCHAR(50),
   duree_indicative INT,
   PRIMARY KEY(id_categorie_regime)
);

CREATE TABLE type_mesures_animaux(
   id_mesure INT AUTO_INCREMENT,
   libelle_mesure VARCHAR(50),
   unite_mesure VARCHAR(10),
   PRIMARY KEY(id_mesure)
);

CREATE TABLE type_animal(
   id_type INT AUTO_INCREMENT,
   libelle VARCHAR(30),
   espèce VARCHAR(50),
   PRIMARY KEY(id_type)
);

CREATE TABLE Utilisateur(
   id_utilisateur INT AUTO_INCREMENT,
   login VARCHAR(50) NOT NULL,
   mot_de_passe VARCHAR(255) NOT NULL,
   nom VARCHAR(50),
   profil VARCHAR(20),
   prenom VARCHAR(50),
   PRIMARY KEY(id_utilisateur),
   UNIQUE(login)
);

CREATE TABLE animal(
   id_animal INT AUTO_INCREMENT,
   date_naissance_animal DATE,
   nom_animal VARCHAR(50),
   adresse_animal TEXT,
   id_type INT NOT NULL,
   PRIMARY KEY(id_animal),
   FOREIGN KEY(id_type) REFERENCES type_animal(id_type)
);

CREATE TABLE regime_animal(
   id_regime INT AUTO_INCREMENT,
   date_debut DATE,
   id_categorie_regime INT NOT NULL,
   PRIMARY KEY(id_regime),
   FOREIGN KEY(id_categorie_regime) REFERENCES categories_regimes(id_categorie_regime)
);

CREATE TABLE poissons(
   id_animal INT,
   type_eau VARCHAR(30),
   comportement VARCHAR(50),
   presence_ecaillles BOOLEAN,
   PRIMARY KEY(id_animal),
   FOREIGN KEY(id_animal) REFERENCES animal(id_animal)
);

CREATE TABLE Reptiles(
   id_animal INT,
   type_eau VARCHAR(50),
   type_reproduction VARCHAR(50),
   temperature_terrarium DECIMAL(5,2),
   PRIMARY KEY(id_animal),
   FOREIGN KEY(id_animal) REFERENCES animal(id_animal)
);

CREATE TABLE Mammifères(
   id_animal INT,
   type_pelage VARCHAR(50),
   PRIMARY KEY(id_animal),
   FOREIGN KEY(id_animal) REFERENCES animal(id_animal)
);

CREATE TABLE Oiseaux(
   id_animal INT,
   couleur_plummage VARCHAR(50),
   type_bec VARCHAR(50),
   capacite_vol BOOLEAN,
   PRIMARY KEY(id_animal),
   FOREIGN KEY(id_animal) REFERENCES animal(id_animal)
);

CREATE TABLE consultation(
   id_consultation INT AUTO_INCREMENT,
   commentaire_consultation TEXT,
   id_animal INT NOT NULL,
   id_regime INT,
   id_convocation INT NOT NULL,
   PRIMARY KEY(id_consultation),
   FOREIGN KEY(id_animal) REFERENCES animal(id_animal),
   FOREIGN KEY(id_regime) REFERENCES regime_animal(id_regime),
   FOREIGN KEY(id_convocation) REFERENCES convocation(id_convocation)
);

CREATE TABLE Convoquer(
   id_animal INT,
   id_convocation INT,
   date_convocation DATE,
   heure_convocation TIME,
   PRIMARY KEY(id_animal, id_convocation),
   FOREIGN KEY(id_animal) REFERENCES animal(id_animal),
   FOREIGN KEY(id_convocation) REFERENCES convocation(id_convocation)
);

CREATE TABLE Contient(
   id_regime INT,
   id_aliment INT,
   quantité DECIMAL(5,2),
   PRIMARY KEY(id_regime, id_aliment),
   FOREIGN KEY(id_regime) REFERENCES regime_animal(id_regime),
   FOREIGN KEY(id_aliment) REFERENCES aliments(id_aliment)
);

CREATE TABLE Bilan(
   id_consultation INT,
   id_mesure INT,
   valeur VARCHAR(50),
   PRIMARY KEY(id_consultation, id_mesure),
   FOREIGN KEY(id_consultation) REFERENCES consultation(id_consultation),
   FOREIGN KEY(id_mesure) REFERENCES type_mesures_animaux(id_mesure)
);

CREATE TABLE correspond(
   id_mesure INT,
   id_type INT,
   PRIMARY KEY(id_mesure, id_type),
   FOREIGN KEY(id_mesure) REFERENCES type_mesures_animaux(id_mesure),
   FOREIGN KEY(id_type) REFERENCES type_animal(id_type)
);
